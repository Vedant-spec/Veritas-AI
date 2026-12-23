import { randomInt } from "node:crypto";
import { route } from "@/lib/server/api";
import { issueToken } from "@/lib/server/services/auth";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const POST = route({ limit: [5, 600] }, async ({ user }) => {
  const code = Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  await issueToken(user.id, "EXTENSION_PAIRING", 5, code);
  return { code, expiresInSeconds: 300 };
});
