import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { decrypt, encrypt } from "./crypto";
import { env } from "./env";

// Private storage. Objects are encrypted by the application before they reach either backend,
// and keys are server-generated, so nothing user-supplied reaches a path or bucket key.
type Driver = { put(key: string, data: Buffer): Promise<void>; get(key: string): Promise<Buffer>; del(key: string): Promise<void> };

function checked(key: string) {
  if (!/^[a-f0-9-]{36}$/.test(key)) throw new Error("invalid storage key");
  return key;
}
const file = (key: string) => path.join(/* turbopackIgnore: true */ env().STORAGE_DIR, key.slice(0, 2), key);

const local: Driver = {
  async put(key, data) { await mkdir(path.dirname(file(key)), { recursive: true }); await writeFile(file(key), data, { mode: 0o600 }); },
  get: (key) => readFile(file(key)),
  del: (key) => rm(file(key), { force: true }),
};

let client: S3Client | undefined;
const s3 = () => (client ??= new S3Client({ region: env().S3_REGION, ...(env().S3_ENDPOINT ? { endpoint: env().S3_ENDPOINT, forcePathStyle: true } : {}) }));
const bucket = () => env().S3_BUCKET ?? (() => { throw new Error("S3_BUCKET is required"); })();
const remote: Driver = {
  async put(key, data) { await s3().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: data })); },
  async get(key) { return Buffer.from(await (await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }))).Body!.transformToByteArray()); },
  async del(key) { await s3().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key })); },
};

const driver = () => (env().STORAGE_DRIVER === "s3" ? remote : local);

export async function putObject(data: Buffer): Promise<string> {
  const key = randomUUID();
  await driver().put(key, encrypt(data, key));
  return key;
}
export const getObject = async (key: string) => decrypt(await driver().get(checked(key)), key);
export const deleteObject = async (key: string) => driver().del(checked(key));
