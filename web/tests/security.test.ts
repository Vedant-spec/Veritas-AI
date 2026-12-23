import { beforeAll, describe, expect, it } from "vitest";
import { base32Encode, totpAt, verifyTotp } from "@/lib/totp";
import { categorize } from "@/lib/risk";
import { sniff } from "@/lib/filetype";
import { passwordSchema } from "@/lib/password-policy";
import { decrypt, encrypt } from "@/lib/server/crypto";
import { hashPassword, verifyPassword } from "@/lib/server/password";

beforeAll(() => {
  Object.assign(process.env, {
    DATABASE_URL: "postgresql://x", APP_URL: "http://localhost:3000", DATA_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"),
    AI_SERVICE_URL: "http://127.0.0.1:8000", AI_SERVICE_TOKEN: "x".repeat(40),
  });
});

describe("TOTP", () => {
  const secret = base32Encode(Buffer.from("12345678901234567890"));
  it("matches the RFC 6238 SHA-1 vectors", () => {
    expect(totpAt(secret, Math.floor(59 / 30))).toBe("287082");
    expect(totpAt(secret, Math.floor(1111111109 / 30))).toBe("081804");
    expect(totpAt(secret, Math.floor(2000000000 / 30))).toBe("279037");
  });
  it("accepts a current code once and rejects replay", () => {
    const step = verifyTotp(secret, "287082", 0, 59_000);
    expect(step).toBe(1);
    expect(verifyTotp(secret, "287082", step!, 59_000)).toBeNull();
    expect(verifyTotp(secret, "abc", 0, 59_000)).toBeNull();
  });
});

describe("encryption at rest", () => {
  it("round-trips, and fails on tampering or a different record", () => {
    const boxed = encrypt(Buffer.from("biometric"), "key-1");
    expect(decrypt(boxed, "key-1").toString()).toBe("biometric");
    expect(boxed.includes("biometric")).toBe(false);
    expect(() => decrypt(boxed, "key-2")).toThrow();
    boxed[boxed.length - 1] ^= 1;
    expect(() => decrypt(boxed, "key-1")).toThrow();
  });
});

describe("passwords", () => {
  it("uses Argon2id and verifies correctly", async () => {
    const h = await hashPassword("correct-horse-battery");
    expect(h.startsWith("$argon2id$")).toBe(true);
    expect(await verifyPassword(h, "correct-horse-battery")).toBe(true);
    expect(await verifyPassword(h, "wrong")).toBe(false);
    expect(await verifyPassword(undefined, "anything")).toBe(false);
  });
  it("enforces the policy", () => {
    expect(passwordSchema.safeParse("short").success).toBe(false);
    expect(passwordSchema.safeParse("password1234567").success).toBe(false);
    expect(passwordSchema.safeParse("Lantern-Orbit-42x").success).toBe(true);
  });
});

describe("upload sniffing", () => {
  const pad = (b: number[]) => Buffer.concat([Buffer.from(b), Buffer.alloc(16)]);
  it("identifies content by magic bytes, not names", () => {
    expect(sniff(pad([0xff, 0xd8, 0xff]))?.mime).toBe("image/jpeg");
    expect(sniff(Buffer.from("<svg onload=alert(1)></svg>"))).toBeNull();
    expect(sniff(Buffer.from("MZ executable content here"))).toBeNull();
    expect(sniff(Buffer.from("\0\0\0\x18ftypheic\0\0\0\0", "latin1"))).toBeNull();
  });
});

describe("risk categories", () => {
  it("applies thresholds at the boundaries", () => {
    expect([34, 35, 69, 70].map((s) => categorize(s))).toEqual(["LOW", "NEEDS_REVIEW", "NEEDS_REVIEW", "HIGH"]);
  });
});
