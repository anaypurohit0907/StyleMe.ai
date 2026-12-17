import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../src";
import { occasionTastePenalty, tasteCompatible } from "../src/rules";

/**
 * T-097 sparse-wardrobe fix (Rei review): the NEW T-097 taste gates must
 * never empty a 3-piece wardrobe into a silent "no outfits" screen. Each
 * case below regressed 1 → 0 outfits with T-097 and must now return the
 * least-bad option, ranked down with honest reasons.
 *
 * The two band-gate empties (office all-f2, casual all-f4) are covered by
 * the least-bad fallback in `recommend()` — `meta.leastBadFallback` is true
 * and the mismatch is named in the reasons.
 */
function g(
  id: string,
  slot: Slot,
  colors: GarmentAttrs["colors"],
  formality: GarmentAttrs["formality"],
): Garment {
  return {
    id,
    attrs: {
      slot,
      colors,
      pattern: "solid",
      fit: "regular",
      formality,
      season: "all",
      material: "medium",
    },
    status: "available",
    photoRef: `local://${id}`,
    addedAt: 0,
    lastWornAt: null,
    corrections: [],
  };
}

const CASES: Array<[string, Garment[], Occasion, number]> = [
  [
    "office all-f2 (band gate fallback)",
    [g("t", "top", ["white"], 2), g("b", "bottom", ["black"], 2), g("s", "shoes", ["white"], 2)],
    "office",
    12,
  ],
  [
    "casual all-f4 (band gate fallback)",
    [g("t", "top", ["white"], 4), g("b", "bottom", ["black"], 4), g("s", "shoes", ["black"], 4)],
    "casual",
    18,
  ],
  [
    "gym f3 bottom",
    [g("t", "top", ["white"], 2), g("b", "bottom", ["grey"], 3), g("s", "shoes", ["white"], 2)],
    "gym",
    22,
  ],
  [
    "beach f3 top",
    [g("t", "top", ["white"], 3), g("b", "bottom", ["navy"], 2), g("s", "shoes", ["white"], 2)],
    "beach",
    28,
  ],
  [
    "casual pink+green",
    [g("t", "top", ["pink"], 2), g("b", "bottom", ["green"], 2), g("s", "shoes", ["white"], 2)],
    "casual",
    18,
  ],
  [
    "errands 28 f3 shoes",
    [g("t", "top", ["white"], 2), g("b", "bottom", ["navy"], 2), g("s", "shoes", ["red"], 3)],
    "errands",
    28,
  ],
  [
    "date teal+red",
    [g("t", "top", ["teal"], 3), g("b", "bottom", ["navy"], 3), g("s", "shoes", ["red"], 3)],
    "date",
    20,
  ],
];

describe("T-097 sparse-wardrobe fix — no silent empty screens", () => {
  for (const [name, wardrobe, occasion, tempC] of CASES) {
    it(`returns at least one ranked outfit for a 3-piece ${name} wardrobe`, () => {
      const res = recommend({
        userId: "sparse-probe",
        wardrobe,
        context: {
          occasion,
          mood: "none",
          weather: { tempC, isRaining: false },
          now: Date.UTC(2026, 11, 17),
        },
        prefs: emptyPreference(),
        topK: 3,
      });
      expect(res.outfits.length).toBeGreaterThan(0);
      expect(Number.isFinite(res.outfits[0]!.score)).toBe(true);
    });
  }
});

describe("T-100 preferred-pool taste filter + least-bad ranking", () => {
  it("prefers clean outfits and filters taste mismatches without hard -Infinity", () => {
    const clean = [g("t", "top", ["white"], 2), g("b", "bottom", ["navy"], 2), g("s", "shoes", ["white"], 2)];
    const officeUnder = [g("t", "top", ["white"], 2), g("b", "bottom", ["black"], 2), g("s", "shoes", ["white"], 2)];
    const casualOver = [g("t", "top", ["white"], 4), g("b", "bottom", ["black"], 4), g("s", "shoes", ["tan"], 3)];
    const hotShoes = [g("t", "top", ["white"], 2), g("b", "bottom", ["navy"], 2), g("s", "shoes", ["black"], 4)];
    const gymOver = [g("t", "top", ["white"], 2), g("b", "bottom", ["grey"], 3), g("s", "shoes", ["white"], 2)];
    const gymLoud = [g("t", "top", ["yellow"], 2), g("b", "bottom", ["green"], 2), g("s", "shoes", ["tan"], 2)];
    const casualLoud = [g("t", "top", ["pink"], 2), g("b", "bottom", ["green"], 2), g("s", "shoes", ["tan"], 2)];

    expect(tasteCompatible(clean, "casual", 18)).toBe(true);
    expect(tasteCompatible(officeUnder, "office", 12)).toBe(false);
    expect(tasteCompatible(casualOver, "casual", 18)).toBe(false);
    expect(tasteCompatible(hotShoes, "errands", 28)).toBe(false);
    expect(tasteCompatible(gymOver, "gym", 22)).toBe(false);
    expect(tasteCompatible(gymLoud, "gym", 22)).toBe(false);
    // Casual loud color stays a soft penalty (no preferred-pool hard reject).
    expect(tasteCompatible(casualLoud, "casual", 18)).toBe(true);
  });

  it("least-bad ranking penalizes sneakers dragging a dressy body down", () => {
    const dressWhite = [g("d", "dress", ["red"], 4), g("s", "shoes", ["white"], 2), g("a", "accessory", ["tan"], 3)];
    const dressTan = [g("d", "dress", ["red"], 4), g("s", "shoes", ["tan"], 3), g("a", "accessory", ["tan"], 3)];
    expect(occasionTastePenalty(dressWhite, "errands", 28).penalty).toBeGreaterThan(
      occasionTastePenalty(dressTan, "errands", 28).penalty + 1,
    );
  });

  it("marks sparse taste-gate fallbacks honestly", () => {
    const res = recommend({
      userId: "sparse-taste-probe",
      wardrobe: [g("t", "top", ["white"], 2), g("b", "bottom", ["grey"], 3), g("s", "shoes", ["white"], 2)],
      context: {
        occasion: "gym",
        mood: "none",
        weather: { tempC: 22, isRaining: false },
        now: Date.UTC(2026, 11, 17),
      },
      prefs: emptyPreference(),
      topK: 3,
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    expect(res.outfits[0]!.reasons.some((r) => /gym/i.test(r.text))).toBe(true);
  });
});
