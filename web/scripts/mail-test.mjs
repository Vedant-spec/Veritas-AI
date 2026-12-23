// Sends one test message and shows the real error if it fails:  npm run mail:test -- you@example.com
import nodemailer from "nodemailer";

const { SMTP_URL, SMTP_USER, SMTP_PASS, SMTP_HOST, SMTP_PORT, MAIL_FROM } = process.env;
const to = process.argv[2] || SMTP_USER;
if (!to || (!SMTP_URL && !(SMTP_USER && SMTP_PASS))) {
  console.error("Set SMTP_USER and SMTP_PASS (or SMTP_URL) in web/.env first. See README.md, Email.");
  process.exit(1);
}
const port = Number(SMTP_PORT || 465);
const transport = nodemailer.createTransport(SMTP_URL || { host: SMTP_HOST || "smtp.gmail.com", port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS.replace(/\s+/g, "") } });
try {
  await transport.sendMail({ from: MAIL_FROM || SMTP_USER, to, subject: "VERITAS AI test email", text: "Email sending works." });
  console.log("Sent to", to);
} catch (e) {
  console.error("Could not send:", e.message);
  process.exit(1);
}
