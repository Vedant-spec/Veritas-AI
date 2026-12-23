import { z } from "zod";

const COMMON = ["password", "123456", "qwerty", "letmein", "veritas", "welcome", "admin"];

export const passwordSchema = z
  .string()
  .min(12, "Use at least 12 characters")
  .max(128, "Use at most 128 characters")
  .refine((p) => new Set(p).size >= 6, "Too repetitive")
  .refine((p) => !COMMON.some((c) => p.toLowerCase().startsWith(c)), "Too easy to guess");
