// Plain-language reading of the scores, for people who should not have to interpret numbers.
// It never says a file is "real": the models can miss fakes, so the best answer is "no signs found".
import type { Category } from "./risk";

export type Tone = "good" | "warn" | "bad" | "idle";
export type Verdict = { tone: Tone; title: string; detail: string };

export function mediaVerdict(category: Category, isDemo: boolean, declaresAi = false): Verdict {
  if (declaresAi) return { tone: "bad", title: "Likely AI-made", detail: "The file's own information says it was made or changed by an AI tool." };
  if (isDemo) return { tone: "idle", title: "Cannot tell", detail: "Demo mode: no detection model checked this file." };
  if (category === "HIGH") return { tone: "bad", title: "Likely fake", detail: "The models found strong signs of manipulation or AI generation. Do not trust it without proof from the source." };
  if (category === "NEEDS_REVIEW") return { tone: "warn", title: "Not sure: check before trusting", detail: "Some signs were found, but not enough to decide. Confirm with the original source." };
  return { tone: "good", title: "No signs of fake found", detail: "This does not prove it is real. Good fakes can pass." };
}

// Rough reading bands chosen for this project. They have not been validated on a dataset.
const ALIKE = 70, DIFFERENT = 40;

export function identityChecks(input: { similarity: number | null; liveness: string | null; photos?: { capture: number; reference: number } | null; isDemo: boolean; thresholds?: { review: number; high: number } }) {
  const { similarity, liveness, photos, isDemo, thresholds = { review: 35, high: 70 } } = input;
  const item = (question: string, tone: Tone, title: string, detail: string) => ({ question, tone, title, detail });

  const same =
    isDemo || similarity == null ? item("Is it the same person?", "idle", "Cannot tell", isDemo ? "Demo mode: no model compared the faces." : "A face was not found in both photos.")
    : similarity >= ALIKE ? item("Is it the same person?", "good", "Faces look alike", `Similarity ${similarity} out of 100.`)
    : similarity >= DIFFERENT ? item("Is it the same person?", "warn", "Not sure", `Similarity ${similarity} out of 100. Compare the photos yourself.`)
    : item("Is it the same person?", "bad", "Faces look different", `Similarity ${similarity} out of 100.`);

  const live =
    liveness === "passed" ? item("Was a live person there?", "good", "Head turn passed", "The head turned the way it was asked to. A video replay could still pass this.")
    : liveness === "failed" ? item("Was a live person there?", "bad", "Head turn failed", "The head did not turn enough, or the wrong way. Try again and turn further.")
    : item("Was a live person there?", "idle", "Not checked", "No head-turn photo was compared.");

  const fake = (question: string, score: number | undefined) =>
    score == null ? item(question, "idle", "Not checked", "No fake detector looked at this photo.")
    : score >= thresholds.high ? item(question, "bad", "Likely fake", `Fake score ${score} out of 100.`)
    : score >= thresholds.review ? item(question, "warn", "Not sure", `Fake score ${score} out of 100.`)
    : item(question, "good", "No signs of fake found", `Fake score ${score} out of 100.`);

  const items = [same, live, fake("Is the camera photo genuine?", photos?.capture), fake("Is the reference photo genuine?", photos?.reference)];
  const has = (tone: Tone) => items.some((i) => i.tone === tone);
  const overall: Verdict =
    has("bad") ? { tone: "bad", title: "Problem found", detail: "At least one check failed. See the red line below." }
    : has("warn") || has("idle") ? { tone: "warn", title: "Not sure: a person must check", detail: "Not every check could give a clear answer." }
    : { tone: "good", title: "Looks consistent", detail: "No problem found. This is not proof of identity; a reviewer makes the final decision." };
  return { overall, items };
}
