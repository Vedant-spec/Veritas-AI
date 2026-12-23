export type Category = "LOW" | "NEEDS_REVIEW" | "HIGH";
export type Thresholds = { review: number; high: number };
export const DEFAULT_THRESHOLDS: Thresholds = { review: 35, high: 70 };

export function categorize(score: number, t: Thresholds = DEFAULT_THRESHOLDS): Category {
  if (score >= t.high) return "HIGH";
  return score >= t.review ? "NEEDS_REVIEW" : "LOW";
}

export const CATEGORY_LABEL: Record<Category, string> = {
  LOW: "Low indication",
  NEEDS_REVIEW: "Needs review",
  HIGH: "High indication",
};

export const DISCLAIMER = "AI signal only. This is not proof of fraud and must not be the sole basis for any decision about a person.";
export const RESEARCH_NOTICE = "Research models: not evaluated on this project's own data. They miss many fakes found online and can flag genuine files.";
export const DEMO_NOTICE = "DEMO MODE: no trained detection model is installed. Scores are synthetic placeholders and say nothing about this file.";
