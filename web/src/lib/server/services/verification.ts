import "server-only";
import { issueToken } from "./auth";
import { sendMail } from "../mailer";
import { env } from "../env";
import { fail } from "../api";

export async function sendVerification(user: { id: string; email: string }) {
  const token = await issueToken(user.id, "EMAIL_VERIFY", 24 * 60);
  await sendMail(user.email, "Confirm your VERITAS AI email", `Confirm your address (valid 24 hours):\n${env().APP_URL}/verify-email#${token}`);
}

export function requireVerified(user: { emailVerifiedAt: Date | null }) {
  if (env().REQUIRE_VERIFIED_EMAIL === "true" && !user.emailVerifiedAt) fail(403, "Confirm your email address first (Settings, Profile)");
}
