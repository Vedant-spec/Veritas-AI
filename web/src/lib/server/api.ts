import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z, ZodError } from "zod";
import type { Role, User } from "@prisma/client";
import { currentSession, hasRole, resolveToken, staffNeedsMfa } from "./session";
import { resolveApiKey } from "./api-keys";
import { rateLimit } from "./ratelimit";
import { env } from "./env";
import { isOwnOrigin } from "../same-origin";
import { reportError } from "./report-error";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export const fail = (status: number, message: string): never => { throw new ApiError(status, message); };

type Ctx = { req: NextRequest; params: Record<string, string>; user: User; sessionId: string; ip: string };
type Options = {
  auth?: "none" | "web" | "extension" | "apikey";
  roles?: Role[];
  limit?: [max: number, windowSec: number];
};

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Single entry point for every API route: CSRF origin check, rate limit, authentication,
 * role enforcement and uniform error responses.
 */
export function route(opts: Options, handler: (ctx: Ctx) => Promise<unknown>) {
  return async (req: NextRequest, context: { params: Promise<Record<string, string>> }) => {
    try {
      const auth = opts.auth ?? "web";
      // Cookie-authenticated and anonymous browser mutations must come from our own origin.
      if (auth !== "extension" && auth !== "apikey" && MUTATING.has(req.method) && !isOwnOrigin(req.headers, env().APP_URL, env().TRUST_FETCH_SITE === "true")) {
        fail(403, "Cross-origin request blocked");
      }
      // Multipart bodies are buffered in memory, so require a declared, bounded size up front.
      if (req.headers.get("content-type")?.startsWith("multipart/")) {
        const length = Number(req.headers.get("content-length"));
        if (!length) fail(411, "Content-Length is required");
        if (length > 105 * 1024 * 1024) fail(413, "File too large");
      }
      // X-Forwarded-For is only meaningful behind a trusted proxy; see DEPLOYMENT_GUIDE.md.
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
      let user: User | undefined, sessionId = "";
      if (auth === "web") {
        const s = await currentSession();
        if (!s) fail(401, "Please sign in");
        ({ user, sessionId } = s!);
      } else if (auth === "apikey") {
        const owner = await resolveApiKey(req.headers.get("authorization")?.replace(/^Bearer /, ""));
        if (!owner) fail(401, "Invalid or revoked API key");
        user = owner!;
      } else if (auth === "extension") {
        const s = await resolveToken(req.headers.get("authorization")?.replace(/^Bearer /, ""), "EXTENSION");
        if (!s) fail(401, "Extension is not connected");
        ({ user, sessionId } = s!);
      }
      if (opts.roles) {
        if (!hasRole(user!, opts.roles)) fail(403, "You do not have permission to do this");
        if (staffNeedsMfa(user!)) fail(403, "Enable MFA before using staff features");
      }
      if (opts.limit) {
        const key = `${req.method}:${req.nextUrl.pathname}:${user?.id ?? ip}`;
        if (!(await rateLimit(key, ...opts.limit))) fail(429, "Too many requests. Please wait and try again.");
      }
      const result = await handler({ req, params: await context.params, user: user!, sessionId, ip });
      if (result instanceof Response) return result;
      return NextResponse.json(result ?? { ok: true }, { headers: { "Cache-Control": "no-store" } });
    } catch (e) {
      if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e instanceof ZodError) return NextResponse.json({ error: e.issues[0]?.message ?? "Invalid input", field: e.issues[0]?.path.join(".") }, { status: 400 });
      reportError(e, { method: req.method, path: req.nextUrl.pathname });
      return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
  };
}

export async function body<T extends z.ZodType>(req: NextRequest, schema: T): Promise<z.infer<T>> {
  if (Number(req.headers.get("content-length") ?? 0) > 64_000) fail(413, "Request too large");
  const json = await req.json().catch(() => fail(400, "Invalid JSON"));
  return schema.parse(json);
}
