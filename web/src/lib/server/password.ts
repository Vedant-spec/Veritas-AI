import "server-only";
import { hash, verify } from "@node-rs/argon2";

// OWASP Argon2id baseline: 19 MiB, t=2, p=1. Algorithm 2 = Argon2id (library default).
const OPTS = { memoryCost: 19456, timeCost: 2, parallelism: 1 };
export const hashPassword = (p: string) => hash(p, OPTS);
let dummy: Promise<string> | undefined;
/** Always performs a verification so unknown accounts take as long as known ones. */
export async function verifyPassword(stored: string | undefined, p: string): Promise<boolean> {
  const target = stored ?? (await (dummy ??= hash("unused-placeholder-password", OPTS)));
  const ok = await verify(target, p).catch(() => false);
  return ok && stored !== undefined;
}
