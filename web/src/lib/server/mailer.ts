import "server-only";
import { appendFile, mkdir } from "node:fs/promises";
import nodemailer from "nodemailer";

// With SMTP_URL set (e.g. smtps://user:pass@smtp.example.com:465) mail is really sent.
// Without it, development writes to a local outbox; production logs an error and sends nothing.
export async function sendMail(to: string, subject: string, body: string) {
  const url = process.env.SMTP_URL;
  if (url) {
    try {
      await nodemailer.createTransport(url).sendMail({ from: process.env.MAIL_FROM ?? "VERITAS AI <no-reply@veritas.local>", to, subject, text: body });
    } catch (e) {
      // Never surface delivery errors to the caller: it would reveal which addresses exist.
      console.error("Email delivery failed:", (e as Error).message);
    }
    return;
  }
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEV_MAILER !== "true") {
    console.error("Email not sent: SMTP_URL is not configured.");
    return;
  }
  await mkdir(".data", { recursive: true });
  await appendFile(".data/outbox.log", `--- ${new Date().toISOString()}\nTo: ${to}\nSubject: ${subject}\n\n${body}\n\n`);
}
