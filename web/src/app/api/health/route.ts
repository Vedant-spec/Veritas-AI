import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { env } from "@/lib/server/env";

export const dynamic = "force-dynamic";

// For load balancers and uptime monitors. Reports up or down only, never versions or configuration.
export async function GET() {
  const up = async (check: () => Promise<unknown>) => { try { await check(); return "up"; } catch { return "down"; } };
  const [database, analysis] = await Promise.all([
    up(() => db.$queryRaw`SELECT 1`),
    up(async () => { const r = await fetch(new URL("/health", env().AI_SERVICE_URL), { signal: AbortSignal.timeout(3000) }); if (!r.ok) throw new Error(); }),
  ]);
  return NextResponse.json({ database, analysis }, { status: database === "up" ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
