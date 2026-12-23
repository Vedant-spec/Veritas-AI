import "server-only";
import { z } from "zod";
import { env } from "./env";

const model = z.object({ name: z.string(), version: z.string(), mode: z.enum(["demo", "research", "production"]) });
const signal = z.object({ title: z.string(), detail: z.string(), severity: z.enum(["info", "warning", "critical"]) });

export const provenanceSchema = z.object({
  credentials: z.object({ status: z.enum(["trusted", "valid", "invalid", "absent", "unreadable", "not_checked"]), detail: z.string(), signer: z.string().optional(), tool: z.string().optional(), actions: z.array(z.string()).optional(), declares_ai: z.boolean().optional() }),
  metadata: z.array(z.object({ name: z.string(), value: z.string() })),
  hints: z.array(signal),
});
export type Provenance = z.infer<typeof provenanceSchema>;

export const analyzeResponse = z.object({
  provenance: provenanceSchema,
  model,
  score: z.number().int().min(0).max(100),
  confidence: z.number().min(0).max(1).nullable(),
  findings: z.array(signal),
  file_checks: z.array(z.object({ name: z.string(), value: z.string() })),
  limitations: z.array(z.string()),
  frames: z.array(z.object({ index: z.number().int(), timestamp_ms: z.number().int(), score: z.number().int().min(0).max(100), image_b64: z.string() })).max(24),
});

export const compareResponse = z.object({
  model,
  similarity: z.number().int().min(0).max(100).nullable(),
  liveness: z.enum(["not_performed", "passed", "failed"]),
  photo_checks: z.object({ capture: z.number().int().min(0).max(100), reference: z.number().int().min(0).max(100) }).nullable(),
  signals: z.array(signal),
  limitations: z.array(z.string()),
});

export class AiError extends Error {
  constructor(message: string, public retryable: boolean) { super(message); }
}

async function call<T>(path: string, form: FormData, schema: z.ZodType<T>): Promise<T> {
  let res: Response;
  try {
    res = await fetch(new URL(path, env().AI_SERVICE_URL), {
      method: "POST", body: form, signal: AbortSignal.timeout(120_000),
      headers: { Authorization: `Bearer ${env().AI_SERVICE_TOKEN}` },
    });
  } catch {
    throw new AiError("The analysis service is unreachable", true);
  }
  if (!res.ok) throw new AiError(res.status === 422 ? "The file could not be decoded" : `Analysis service error (${res.status})`, res.status >= 500);
  const parsed = schema.safeParse(await res.json());
  if (!parsed.success) throw new AiError("Analysis service returned an invalid response", false);
  return parsed.data;
}

const blob = (b: Buffer, type: string) => new Blob([new Uint8Array(b)], { type });

export function analyzeMedia(data: Buffer, mime: string, kind: "IMAGE" | "VIDEO") {
  const form = new FormData();
  form.set("kind", kind.toLowerCase());
  form.set("mime", mime);
  form.set("file", blob(data, mime), "media");
  return call("/v1/analyze", form, analyzeResponse);
}

export function compareFaces(capture: Buffer, reference: Buffer, liveness?: { turn: Buffer; direction: string }) {
  const form = new FormData();
  form.set("capture", blob(capture, "image/jpeg"), "capture");
  form.set("reference", blob(reference, "image/jpeg"), "reference");
  if (liveness) {
    form.set("turn", blob(liveness.turn, "image/jpeg"), "turn");
    form.set("direction", liveness.direction);
  }
  return call("/v1/compare", form, compareResponse);
}
