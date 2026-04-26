import { describe, expect, it } from "vitest";
// @ts-expect-error — JS module without type declarations.
import { checkCIYaml } from "../scripts/check-ci-yaml.mjs";

describe("ci.yml config", () => {
  it("declares the required matrix and pipeline steps", () => {
    const summary = checkCIYaml() as {
      versions: string[];
      stepCount: number;
      runCount: number;
    };
    expect(summary.versions).toEqual(expect.arrayContaining(["20.x", "22.x"]));
    expect(summary.runCount).toBeGreaterThanOrEqual(8);
  });
});
