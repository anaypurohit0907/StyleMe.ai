import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * T-162 asset-shape test — the shipped subtype v2 head's meta must be
 * internally consistent with the tagger's contract and the engine's
 * exact-string sets. Pure data validation; no model load.
 */

type Meta = {
  labels: string[];
  slot_by_label: Record<string, string>;
  store_as?: Record<string, string>;
  parent_by_label?: Record<string, string>;
  parent_fallback?: number;
  acc: number;
  input: number[];
  normalize: { mean: number[]; std: number[] };
};

const meta = JSON.parse(
  readFileSync(join(__dirname, "../../../apps/mobile/assets/vision/subtype_mobilenet.json"), "utf8"),
) as Meta;

describe("T-162 subtype v2 asset shape", () => {
  it("15 fine classes, no cardigan (merged into sweater per the ship call)", () => {
    expect(meta.labels).toHaveLength(15);
    expect(meta.labels).not.toContain("cardigan");
    expect(meta.labels).toContain("sweater");
  });

  it("store_as maps every label to an engine-compatible stored string", () => {
    expect(Object.keys(meta.store_as ?? {}).sort()).toEqual([...meta.labels].sort());
    for (const v of Object.values(meta.store_as ?? {})) expect(v.length).toBeGreaterThan(0);
    expect(meta.store_as?.["sneaker"]).toBe("sneakers");
    expect(meta.store_as?.["heel"]).toBe("heels");
    expect(meta.store_as?.["boot"]).toBe("boots");
  });

  it("parent fallback maps into v1-era coarse strings below the confidence floor", () => {
    expect(meta.parent_fallback).toBeGreaterThan(0);
    expect(meta.parent_fallback).toBeLessThan(0.7);
    for (const [k, v] of Object.entries(meta.parent_by_label ?? {})) {
      expect(meta.labels).toContain(k);
      expect(v.length).toBeGreaterThan(0);
    }
    expect(meta.parent_by_label?.["blouse"]).toBe("button-down shirt");
  });

  it("envelope: 224 input, ImageNet norm (vision path — no T-161 interaction)", () => {
    expect(meta.input).toEqual([1, 3, 224, 224]);
    expect(meta.normalize.mean).toEqual([0.485, 0.456, 0.406]);
    expect(meta.normalize.std).toEqual([0.229, 0.224, 0.225]);
  });

  it("disclosed accuracy rides with the artifact (0.798 macro, lead-call number)", () => {
    expect(meta.acc).toBeGreaterThanOrEqual(0.79);
    expect(meta.acc).toBeLessThan(0.8);
  });
});
