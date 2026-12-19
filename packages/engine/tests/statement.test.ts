import { describe, expect, it } from "vitest";
import type { Garment } from "@styleme/schema";
import { statementRule } from "../src/rules";
import { TUNABLES } from "../src/tunables";
import type { RuleCtx } from "../src/rules";

/**
 * T-150: accessory statement mass — cutout area × chroma against the
 * occasion. Contract: absent `statement` (and non-accessories) = silent
 * no-op, byte-identical legacy behavior; loud statements draw a curve
 * penalty at quiet occasions; party earns a bonus; date/beach neutral.
 */

const base = {
  status: "available" as const,
  photoRef: "local://x",
  addedAt: 0,
  lastWornAt: null,
  corrections: [],
};

function garment(over: Partial<Garment["attrs"]>, slot = "accessory"): Garment {
  return {
    ...base,
    id: "a",
    attrs: {
      slot,
      colors: ["gold"],
      pattern: "solid",
      fit: "regular",
      formality: 2,
      season: "all",
      material: "light",
      ...over,
    },
  } as Garment;
}

function ctx(occasion: RuleCtx["context"]["occasion"]): RuleCtx {
  return {
    wardrobeHasNeutral: false,
    context: { occasion, mood: "none", weather: { tempC: 20, isRaining: false }, now: 0 },
    prefs: {
      colors: {},
      patterns: {},
      fits: {},
      formalityCenter: 3,
      neverMix: [],
      patternMixing: 0.5,
      explore: 0.5,
    },
  } as unknown as RuleCtx;
}

describe("T-150 statementRule", () => {
  it("absent statement = silent no-op (golden legacy)", () => {
    const r = statementRule([garment({})], ctx("office"));
    expect(r.score).toBe(0);
  });

  it("non-accessory statement is ignored by the rule", () => {
    const r = statementRule([garment({ statement: 0.9, slot: "top" })], ctx("office"));
    expect(r.score).toBe(0);
  });

  it("quiet occasion: statement past threshold draws a curve penalty", () => {
    const loud = statementRule([garment({ statement: 1 })], ctx("office"));
    expect(loud.score).toBeCloseTo(-TUNABLES.statementLoud, 3);
    expect(loud.text).toContain("loud");
    // Mid curve: half the distance from 0.5 to 1.
    const mid = statementRule([garment({ statement: 0.75 })], ctx("office"));
    expect(mid.score).toBeCloseTo(-TUNABLES.statementLoud * 0.5, 3);
  });

  it("quiet occasion: statement at or below 0.5 is neutral", () => {
    expect(statementRule([garment({ statement: 0.5 })], ctx("office")).score).toBe(0);
    expect(statementRule([garment({ statement: 0.2 })], ctx("gym")).score).toBe(0);
  });

  it("party: statement earns the evening bonus", () => {
    const r = statementRule([garment({ statement: 0.8 })], ctx("party"));
    expect(r.score).toBeCloseTo(TUNABLES.statementEvening * 0.8, 3);
    expect(r.text).toContain("party");
  });

  it("date and beach stay neutral (vibe call, no signal)", () => {
    expect(statementRule([garment({ statement: 0.95 })], ctx("date")).score).toBe(0);
    expect(statementRule([garment({ statement: 0.95 })], ctx("beach")).score).toBe(0);
  });

  it("multiple accessories: the loudest carries the verdict", () => {
    const quiet = garment({ statement: 0.3 });
    const loud = garment({ statement: 0.9 });
    const r = statementRule([quiet, loud], ctx("office"));
    expect(r.score).toBeCloseTo(-TUNABLES.statementLoud * 0.8, 3);
  });
});
