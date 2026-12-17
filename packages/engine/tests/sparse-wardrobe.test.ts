import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../src";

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
