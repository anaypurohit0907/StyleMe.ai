import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FabricClassSchema } from "@styleme/schema";

/**
 * T-188: the shipped `probes.json` asset must carry the `fabric` probe group
 * in the exact mobile consumer format — labels + label-major W (n×512) + b —
 * alongside the existing slot/formality/color groups. Guards the asset in CI
 * so a bad export can't ship silently.
 */
describe("T-188 mobile probes asset — fabric group", () => {
  const probes = JSON.parse(
    readFileSync(new URL("../../mobile/assets/vision/probes.json", import.meta.url), "utf8"),
  ) as Record<string, { labels: string[]; W: number[][]; b: number[]; acc?: number; n?: number }>;

  it("keeps the existing probe groups intact", () => {
    for (const group of ["slot", "formality", "color"]) {
      const p = probes[group];
      expect(p, group).toBeDefined();
      expect(p!.labels.length, group).toBe(p!.W.length);
      expect(p!.W.every((row) => row.length === 512), group).toBe(true);
      expect(p!.b.length, group).toBe(p!.labels.length);
    }
  });

  it("ships a valid fabric group (9 kept classes, 512-d, finite weights)", () => {
    const fabric = probes["fabric"];
    expect(fabric).toBeDefined();
    const labels = fabric!.labels;
    expect(labels.length).toBe(9);
    expect(new Set(labels).size).toBe(9);
    const valid = new Set<string>(FabricClassSchema.options);
    for (const label of labels) {
      expect(valid.has(label), label).toBe(true);
      expect(label).not.toBe("__none__");
    }
    expect(fabric!.W.length).toBe(labels.length);
    for (const row of fabric!.W) {
      expect(row.length).toBe(512);
      expect(row.every((x) => typeof x === "number" && Number.isFinite(x))).toBe(true);
    }
    expect(fabric!.b.length).toBe(labels.length);
    expect(fabric!.b.every((x) => typeof x === "number" && Number.isFinite(x))).toBe(true);
    expect(fabric!.acc).toBeGreaterThan(0.8);
    expect(fabric!.n).toBeGreaterThan(1000);
  });
});
