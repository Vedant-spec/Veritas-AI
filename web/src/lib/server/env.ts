import "server-only";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  APP_URL: z.url(),
  DATA_ENCRYPTION_KEY: z.string().refine((v) => Buffer.from(v, "base64").length === 32, "must be 32 bytes, base64"),
  AI_SERVICE_URL: z.url(),
  AI_SERVICE_TOKEN: z.string().min(32),
  STORAGE_DIR: z.string().default(".data/storage"),
  SMTP_URL: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  REQUIRE_VERIFIED_EMAIL: z.enum(["true", "false"]).default("false"),
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  S3_BUCKET: z.string().optional(),
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default("us-east-1"),
  TRUST_FETCH_SITE: z.enum(["true", "false"]).default("false"),
  REQUIRE_STAFF_MFA: z.enum(["true", "false"]).default("true"),
});

let cached: z.infer<typeof schema> | undefined;
export function env() {
  return (cached ??= schema.parse(process.env));
}
