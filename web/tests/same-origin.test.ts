import { describe, expect, it } from "vitest";
import { isOwnOrigin } from "@/lib/same-origin";

const app = "https://app.example.test";
const h = (values: Record<string, string>) => new Headers(values);

describe("own-origin check", () => {
  it("normally accepts only our own Origin", () => {
    expect(isOwnOrigin(h({ origin: app }), app, false)).toBe(true);
    expect(isOwnOrigin(h({ origin: "https://evil.example" }), app, false)).toBe(false);
    expect(isOwnOrigin(h({ origin: "http://localhost:3000", "sec-fetch-site": "same-origin" }), app, false)).toBe(false);
    expect(isOwnOrigin(h({}), app, false)).toBe(false);
  });
  it("behind a proxy that rewrites Origin, relies on the browser's own same-origin mark", () => {
    const rewritten = "http://localhost:3000";
    expect(isOwnOrigin(h({ origin: rewritten, "sec-fetch-site": "same-origin" }), app, true)).toBe(true);
    for (const site of ["cross-site", "same-site", "none"]) expect(isOwnOrigin(h({ origin: rewritten, "sec-fetch-site": site }), app, true)).toBe(false);
    expect(isOwnOrigin(h({ origin: rewritten }), app, true)).toBe(false);
  });
});
