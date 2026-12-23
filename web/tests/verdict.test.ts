import { describe, expect, it } from "vitest";
import { identityChecks, mediaVerdict } from "@/lib/verdict";

const good = { similarity: 90, liveness: "passed", photos: { capture: 5, reference: 8 }, isDemo: false };

describe("plain-language verdicts", () => {
  it("never calls a file real, and says nothing in demo mode", () => {
    expect(mediaVerdict("LOW", false).title).toBe("No signs of fake found");
    expect(mediaVerdict("HIGH", false).tone).toBe("bad");
    expect(mediaVerdict("LOW", true).title).toBe("Cannot tell");
  });
  it("is only positive when every identity check is", () => {
    expect(identityChecks(good).overall.tone).toBe("good");
    expect(identityChecks({ ...good, liveness: "failed" }).overall.title).toBe("Problem found");
    expect(identityChecks({ ...good, similarity: 20 }).overall.tone).toBe("bad");
    expect(identityChecks({ ...good, photos: { capture: 90, reference: 5 } }).overall.tone).toBe("bad");
    expect(identityChecks({ ...good, photos: null }).overall.tone).toBe("warn");
    expect(identityChecks({ ...good, isDemo: true }).overall.tone).toBe("warn");
  });
});
