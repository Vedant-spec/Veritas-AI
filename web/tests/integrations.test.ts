import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import { SMTPServer } from "smtp-server";
import { createServer, type Server } from "node:http";
import { sendMail } from "@/lib/server/mailer";
import { deleteObject, getObject, putObject } from "@/lib/server/storage";

let smtp: SMTPServer, s3: Server;
const objects = new Map<string, Buffer>();
const mail: string[] = [];

beforeAll(async () => {
  smtp = new SMTPServer({ authOptional: true, disabledCommands: ["STARTTLS", "AUTH"], onData(stream, _s, done) { let m = ""; stream.on("data", (c) => (m += c)); stream.on("end", () => { mail.push(m); done(); }); } });
  await new Promise<void>((r) => smtp.listen(0, "127.0.0.1", () => r()));
  // Minimal S3-compatible endpoint: enough for put, get and delete of single objects.
  s3 = createServer((req, res) => {
    const key = req.url!.split("?")[0]!;
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      if (req.method === "PUT") objects.set(key, Buffer.concat(chunks));
      else if (req.method === "DELETE") objects.delete(key);
      const found = objects.get(key);
      if (req.method === "GET" && !found) return void res.writeHead(404, { "content-type": "application/xml" }).end("<Error><Code>NoSuchKey</Code></Error>");
      res.writeHead(req.method === "DELETE" ? 204 : 200).end(req.method === "GET" ? found : undefined);
    });
  });
  await new Promise<void>((r) => s3.listen(0, "127.0.0.1", () => r()));
  const endpoint = `http://127.0.0.1:${(s3.address() as AddressInfo).port}`;
  // Placeholder credentials for the local test endpoint; not secrets.
  Object.assign(process.env, {
    DATABASE_URL: "postgresql://x", APP_URL: "http://localhost:3000", DATA_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"),
    AI_SERVICE_URL: "http://127.0.0.1:8000", AI_SERVICE_TOKEN: "x".repeat(40),
    SMTP_URL: `smtp://127.0.0.1:${(smtp.server.address() as AddressInfo).port}`,
    STORAGE_DRIVER: "s3", S3_BUCKET: "media", S3_ENDPOINT: endpoint, AWS_ACCESS_KEY_ID: "test", AWS_SECRET_ACCESS_KEY: "test",
  });
});
afterAll(() => { smtp.close(); s3.close(); });

describe("SMTP delivery", () => {
  it("sends through the configured server", async () => {
    await sendMail("someone@example.test", "Hello", "Body text here");
    expect(mail[0]).toContain("Subject: Hello");
    expect(mail[0]).toContain("Body text here");
  });
});

describe("S3 storage driver", () => {
  it("stores encrypted objects and deletes them", async () => {
    const key = await putObject(Buffer.from("private bytes"));
    expect([...objects.values()][0]!.toString()).not.toContain("private bytes");
    expect((await getObject(key)).toString()).toBe("private bytes");
    await deleteObject(key);
    await expect(getObject(key)).rejects.toThrow();
  });
});
