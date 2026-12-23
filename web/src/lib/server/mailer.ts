import "server-only";
import { appendFile, mkdir } from "node:fs/promises";
import nodemailer from "nodemailer";

// Sends through SMTP_URL, or through SMTP_USER + SMTP_PASS (Gmail by default, using an app password).
// With neither, development writes to a local outbox; production logs an error and sends nothing.
export function transportOptions() {
  const { SMTP_URL, SMTP_USER, SMTP_PASS, SMTP_HOST, SMTP_PORT } = process.env;
  if (SMTP_URL) return SMTP_URL;
  if (!SMTP_USER || !SMTP_PASS) return null;
  const port = Number(SMTP_PORT || 465);
  // Google shows app passwords in groups of four; the spaces are not part of the password.
  return { host: SMTP_HOST || "smtp.gmail.com", port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS.replace(/\s+/g, "") } };
}

export const mailFrom = () => process.env.MAIL_FROM || process.env.SMTP_USER || "VERITAS AI <no-reply@veritas.local>";

export async function sendMail(to: string, subject: string, body: string) {
  const options = transportOptions();
  // ".test" is a reserved domain that can never receive mail: seed and test accounts stay local.
  const local = to.endsWith(".test") && process.env.NODE_ENV !== "test";
  if (options && !local) {
    try {
      await nodemailer.createTransport(options as string).sendMail({ from: mailFrom(), to, subject, text: body });
    } catch (e) {
      // Never surface delivery errors to the caller: it would reveal which addresses exist.
      console.error("Email delivery failed:", (e as Error).message);
    }
    return;
  }
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEV_MAILER !== "true") {
    console.error("Email not sent: SMTP is not configured.");
    return;
  }
  await mkdir(".data", { recursive: true });
  await appendFile(".data/outbox.log", `--- ${new Date().toISOString()}\nTo: ${to}\nSubject: ${subject}\n\n${body}\n\n`);
}
