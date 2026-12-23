import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = "src/app/api";

describe("OpenAPI document", () => {
  it("lists exactly the methods the route files export", () => {
    const actual = readdirSync(root, { recursive: true, encoding: "utf8" })
      .filter((f) => f.endsWith("route.ts"))
      .flatMap((f) => {
        const url = "/api/" + path.dirname(f).split(path.sep).join("/").replace(/\[(\w+)\]/g, "{$1}");
        return [...readFileSync(path.join(root, f), "utf8").matchAll(/^export (?:const|async function|function) (GET|POST|PUT|PATCH|DELETE)\b/gm)].map((m) => `${m[1]} ${url}`);
      });
    const doc = JSON.parse(readFileSync("public/openapi.json", "utf8")) as { paths: Record<string, Record<string, unknown>> };
    const documented = Object.entries(doc.paths).flatMap(([url, ops]) => Object.keys(ops).map((m) => `${m.toUpperCase()} ${url}`));
    expect(documented.sort()).toEqual(actual.sort());
  });
});
