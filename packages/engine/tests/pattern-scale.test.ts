/**
 * T-151 D13 — pattern scale/boldness metric + patternRule consumer.
 *
 * Synthetic checks/stripes calibrate the FFT dominant-frequency + edge
 * density score (fine ≈ 0.14, medium ≈ 0.49, large ≈ 0.74); the rule pins
 * the bold×bold penalty and the legacy no-op (no patternScale = old scoring).
 */
import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { patternRule } from "../src/rules";
import { PATTERN_SCALE_LARGE_MIN, PATTERN_SCALE_SMALL_MAX, patternScaleBand, patternScaleFromGray } from "../src/pattern-scale";
import { TUNABLES } from "../src/tunables";
import { makeContext } from "./helpers";

const N = 64;

function checker(cell: number): Float32Array {
  const g = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      g[y * N + x] = (Math.floor(x / cell) + Math.floor(y / cell)) % 2 ? 0.85 : 0.15;
    }
  }
  return g;
}

function stripes(period: number): Float32Array {
  const g = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      g[y * N + x] = x % period < period / 2 ? 0.8 : 0.2;
    }
  }
  return g;
}

function item(id: string, over: Partial<GarmentAttrs>): Garment {
  return {
    id,
    attrs: {
      slot: "top",
      colors: ["white"],
      pattern: "solid",
      fit: "regular",
      formality: 2,
      season: "all",
      material: "medium",
      ...over,
    } as GarmentAttrs,
    status: "available",
    photoRef: "",
    addedAt: 0,
    lastWornAt: null,
    corrections: [],
  };
}

function ruleCtx() {
  return {
    context: makeContext({ occasion: "casual", tempC: 20 }),
    prefs: emptyPreference(),
    wardrobeHasNeutral: true,
  } as never;
}

describe("T-151 patternScaleFromGray", () => {
  it("orders fine < medium < large prints on synthetic checks", () => {
    const fine = patternScaleFromGray(checker(4));
    const med = patternScaleFromGray(checker(8));
    const large = patternScaleFromGray(checker(16));
    expect(fine.score).toBeLessThan(PATTERN_SCALE_SMALL_MAX);
    expect(med.score).toBeGreaterThanOrEqual(PATTERN_SCALE_SMALL_MAX);
    expect(med.score).toBeLessThan(PATTERN_SCALE_LARGE_MIN);
    expect(large.score).toBeGreaterThanOrEqual(PATTERN_SCALE_LARGE_MIN);
    expect(fine.score).toBeLessThan(med.score);
    expect(med.score).toBeLessThan(large.score);
    // FFT: dominant frequency falls as print scale grows.
    expect(fine.dominantFreq).toBeGreaterThan(med.dominantFreq);
    expect(med.dominantFreq).toBeGreaterThan(large.dominantFreq);
    expect(fine.edgeDensity).toBeGreaterThan(large.edgeDensity);
  });

  it("orders fine stripes < wide stripes", () => {
    expect(patternScaleFromGray(stripes(4)).score).toBeLessThan(
      patternScaleFromGray(stripes(16)).score,
    );
  });

  it("scores a flat/solid crop as quiet (0) and survives malformed input", () => {
    const solid = new Float32Array(N * N).fill(0.5);
    expect(patternScaleFromGray(solid).score).toBe(0);
    expect(patternScaleFromGray(new Float32Array(10)).score).toBe(0);
  });

  it("bands map score ranges to small/medium/large", () => {
    expect(patternScaleBand(0.1)).toBe("small");
    expect(patternScaleBand(0.5)).toBe("medium");
    expect(patternScaleBand(0.9)).toBe("large");
  });
});

describe("T-151 patternRule consumer (bold × bold)", () => {
  const boldA = item("a", {
    slot: "top",
    pattern: "floral",
    colors: ["black", "white"],
    patternScale: 0.8,
  });
  const boldB = item("b", {
    slot: "bottom",
    pattern: "check",
    colors: ["black", "white"],
    patternScale: 0.75,
  });
  const smallA = item("c", {
    slot: "top",
    pattern: "striped",
    colors: ["black", "white"],
    patternScale: 0.15,
  });
  const smallB = item("d", {
    slot: "bottom",
    pattern: "striped",
    colors: ["black", "white"],
    patternScale: 0.2,
  });

  it("penalizes two bold prints by TUNABLES.patternBoldClash and says why", () => {
    const res = patternRule([boldA, boldB], ruleCtx());
    const legacy = patternRule(
      [
        item("a2", { slot: "top", pattern: "floral", colors: ["black", "white"] }),
        item("b2", { slot: "bottom", pattern: "check", colors: ["black", "white"] }),
      ],
      ruleCtx(),
    );
    expect(res.score).toBeCloseTo(legacy.score - TUNABLES.patternBoldClash, 6);
    expect(res.text).toContain("Two bold prints");
    expect(legacy.text).toContain("share a base color");
  });

  it("does not penalize two small-scale prints (legacy scoring holds)", () => {
    const res = patternRule([smallA, smallB], ruleCtx());
    const legacy = patternRule(
      [
        item("c2", { slot: "top", pattern: "striped", colors: ["black", "white"] }),
        item("d2", { slot: "bottom", pattern: "striped", colors: ["black", "white"] }),
      ],
      ruleCtx(),
    );
    expect(res.score).toBeCloseTo(legacy.score, 6);
    expect(res.text).toContain("share a base color");
  });

  it("one bold + one small print keeps legacy scoring", () => {
    const res = patternRule([boldA, smallB], ruleCtx());
    const legacy = patternRule(
      [
        item("a3", { slot: "top", pattern: "floral", colors: ["black", "white"] }),
        item("d3", { slot: "bottom", pattern: "striped", colors: ["black", "white"] }),
      ],
      ruleCtx(),
    );
    expect(res.score).toBeCloseTo(legacy.score, 6);
  });
});
