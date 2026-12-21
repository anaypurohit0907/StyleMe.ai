import { describe, expect, it } from "vitest";
import {
  ColorHsvSchema,
  FitSchema,
  GarmentAttrsSchema,
  PatternSchema,
} from "@styleme/schema";
import { diffCorrections } from "@styleme/schema/corrections";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { patternRule, silhouetteRule } from "../src/rules";
import type { RuleCtx } from "../src/rules";

/**
 * T-166: additive tag-editor vocabulary — expanded pattern/fit enums and the
 * optional precise-HSV color pick. Legacy values and engine behavior stay
 * unchanged; new values typecheck and score finitely.
 */

function garment(id: string, slot: Garment["attrs"]["slot"], over: Partial<GarmentAttrs> = {}): Garment {
  return {
    id,
    attrs: {
      slot,
      colors: ["black"],
      pattern: "solid",
      fit: "regular",
      formality: 2,
      season: "all",
      material: "medium",
      ...over,
    },
    status: "available",
    photoRef: "",
    addedAt: 0,
    lastWornAt: null,
    corrections: [],
  };
}

const rc = {
  wardrobeHasNeutral: false,
  context: { occasion: "casual", mood: "none", weather: { tempC: 20, isRaining: false }, now: 0 },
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

describe("T-166 expanded tag options", () => {
  it("schema keeps legacy pattern/fit values and accepts new fashion options", () => {
    for (const p of ["solid", "striped", "check", "floral", "graphic", "animal", "other"]) {
      expect(PatternSchema.parse(p)).toBe(p);
    }
    for (const p of [
      "plaid",
      "houndstooth",
      "paisley",
      "geometric",
      "camo",
      "tie-dye",
      "ombre",
      "color-block",
      "polka-dot",
      "abstract",
    ]) {
      expect(PatternSchema.parse(p)).toBe(p);
    }
    for (const f of ["slim", "regular", "relaxed", "oversized"]) {
      expect(FitSchema.parse(f)).toBe(f);
    }
    for (const f of ["skin-tight", "tailored", "loose", "boxy", "wide-leg", "baggy"]) {
      expect(FitSchema.parse(f)).toBe(f);
    }
    expect(() => PatternSchema.parse("tartan-bogus")).toThrow();
    expect(() => FitSchema.parse("flared-bogus")).toThrow();
  });

  it("colorHsv is optional, bounded, and accepted on attrs", () => {
    expect(ColorHsvSchema.parse({ h: 110, s: 0.4, v: 0.85 })).toEqual({ h: 110, s: 0.4, v: 0.85 });
    expect(() => ColorHsvSchema.parse({ h: 361, s: 0.4, v: 0.85 })).toThrow();
    expect(() => ColorHsvSchema.parse({ h: 100, s: 1.2, v: 0.5 })).toThrow();
    expect(() => ColorHsvSchema.parse({ h: 100, s: 0.5, v: -0.1 })).toThrow();
    const attrs = garment("t", "top").attrs;
    expect(GarmentAttrsSchema.parse(attrs).colorHsv).toBeUndefined();
    const parsed = GarmentAttrsSchema.parse({
      ...attrs,
      colors: ["green"],
      colorHsv: [{ h: 110, s: 0.4, v: 0.85 }],
    });
    expect(parsed.colorHsv?.[0]?.h).toBe(110);
  });

  it("corrections diff accepts new pattern/fit values and preserves legacy ones", () => {
    const before = garment("t", "top").attrs;
    const after: GarmentAttrs = { ...before, pattern: "plaid", fit: "tailored" };
    const diff = diffCorrections(before, after);
    expect(diff).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "pattern", from: "solid", to: "plaid" }),
        expect.objectContaining({ field: "fit", from: "regular", to: "tailored" }),
      ]),
    );
  });

  it("silhouette + pattern rules stay finite for new fit/pattern values", () => {
    const pairs: [GarmentAttrs["fit"], GarmentAttrs["fit"]][] = [
      ["skin-tight", "wide-leg"],
      ["tailored", "loose"],
      ["boxy", "baggy"],
      ["regular", "regular"],
    ];
    for (const [tf, bf] of pairs) {
      const res = silhouetteRule([garment("t", "top", { fit: tf }), garment("b", "bottom", { fit: bf })], rc);
      expect(Number.isFinite(res.score)).toBe(true);
    }
    // Legacy regular|regular score unchanged.
    expect(silhouetteRule([garment("t", "top"), garment("b", "bottom")], rc).score).toBe(0.4);
    // New non-solid pattern counts as a statement piece like existing patterns.
    const res = patternRule(
      [garment("t", "top", { pattern: "houndstooth" }), garment("b", "bottom")],
      rc,
    );
    expect(res.score).toBe(0.5);
    // Solid palette unchanged.
    expect(patternRule([garment("t", "top"), garment("b", "bottom")], rc).score).toBe(0.2);
  });
});
