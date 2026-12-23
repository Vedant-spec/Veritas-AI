import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { consumeToken, findToken } from "@/lib/server/services/auth";
import { createSession } from "@/lib/server/session";
import { rateLimit } from "@/lib/server/ratelimit";
import { audit } from "@/lib/server/audit";

// Unauthenticated by design: the single-use pairing code is the credential. It is called from the
// extension origin, so the same-origin rule of route() does not apply; no cookies are read or set.
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!(await rateLimit(`ext-connect:${ip}`, 8, 600))) return NextResponse.json({ error: "Too many attempts" }, { status: 429 });
  const parsed = z.object({ code: z.string().length(10) }).safeParse(await req.json().catch(() => null));
  const t = parsed.success ? await findToken(parsed.data.code.toUpperCase(), "EXTENSION_PAIRING") : null;
  if (!t) return NextResponse.json({ error: "That code is invalid or expired" }, { status: 401 });
  await consumeToken(t.id);
  const token = await createSession(t.userId, "EXTENSION");
  await audit({ actorId: t.userId, action: "extension.connected", target: t.userId });
  return NextResponse.json({ token, name: t.user.name, email: t.user.email }, { headers: { "Cache-Control": "no-store" } });
}
