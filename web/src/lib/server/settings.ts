import "server-only";
import { z } from "zod";
import { db } from "./db";

export const settingsSchema = z
  .object({
    retentionDays: z.number().int().min(1).max(365),
    identityRetentionDays: z.number().int().min(1).max(90),
    maxImageMb: z.number().int().min(1).max(25),
    maxVideoMb: z.number().int().min(5).max(100),
    reviewThreshold: z.number().int().min(1).max(98),
    highThreshold: z.number().int().min(2).max(99),
    registrationOpen: z.boolean(),
  })
  .refine((s) => s.reviewThreshold < s.highThreshold, { message: "Review threshold must be below the high threshold", path: ["reviewThreshold"] });

export type Settings = z.infer<typeof settingsSchema>;
export const DEFAULT_SETTINGS: Settings = {
  retentionDays: 30, identityRetentionDays: 7, maxImageMb: 10, maxVideoMb: 50,
  reviewThreshold: 35, highThreshold: 70, registrationOpen: true,
};

export async function getSettings(): Promise<Settings> {
  const row = await db.systemSetting.findUnique({ where: { key: "platform" } });
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<Settings>) ?? {}) };
}

export async function saveSettings(s: Settings) {
  await db.systemSetting.upsert({ where: { key: "platform" }, create: { key: "platform", value: s }, update: { value: s } });
}
