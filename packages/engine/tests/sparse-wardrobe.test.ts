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
    // T-229 F-P4 (batch-05 #56): loud complementary pairs are rejected from
    // the preferred pool on every non-party occasion (T-103 soft-edge was
    // too permissive); sparse fallback still returns them marked least-bad.
    expect(tasteCompatible(casualLoud, "casual", 18)).toBe(false);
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

describe("T-231 T-229 F-P4 + F-P8 — loud complementary clash gate + least-bad coherence", () => {
  it("tasteCompatible rejects loud pairs on non-party occasions; party stays the color-play exception", () => {
    const pinkGreen = [g("t", "top", ["pink"], 2), g("b", "bottom", ["green"], 2), g("s", "shoes", ["white"], 2)];
    const tealRed = [g("t", "top", ["teal"], 3), g("b", "bottom", ["red"], 3), g("s", "shoes", ["black"], 3)];
    expect(tasteCompatible(pinkGreen, "casual", 14)).toBe(false);
    expect(tasteCompatible(pinkGreen, "party", 20)).toBe(true);
    expect(tasteCompatible(tealRed, "date", 22)).toBe(false);
    expect(tasteCompatible(tealRed, "party", 22)).toBe(true);
    // Narrow gate: red+green stays out of the preferred-pool loud pairs so
    // never-mix reporting and uniqueness headroom are preserved (F-P8 is a
    // least-bad coherence penalty, not a pool rejection).
    const redGreen = [g("t", "top", ["red"], 2), g("b", "bottom", ["green"], 2), g("s", "shoes", ["white"], 2)];
    expect(tasteCompatible(redGreen, "casual", 22)).toBe(true);
  });

  it("occasionTastePenalty names the loud clash on casual/date/gym least-bad rows (F-P8 red-over-green)", () => {
    const casual = occasionTastePenalty(
      [g("t", "top", ["pink"], 2), g("b", "bottom", ["green"], 2), g("s", "shoes", ["white"], 2)],
      "casual",
      14,
    );
    expect(casual.penalty).toBeGreaterThanOrEqual(3.5);
    expect(casual.notes.join(" ")).toContain("loud complementary clash");
    const date = occasionTastePenalty(
      [g("t", "top", ["teal"], 3), g("b", "bottom", ["red"], 3), g("s", "shoes", ["black"], 3)],
      "date",
      22,
    );
    expect(date.penalty).toBeGreaterThanOrEqual(3.5);
    expect(date.notes.join(" ")).toContain("loud complementary clash");
    const gym = occasionTastePenalty(
      [g("t", "top", ["white"], 2), g("b", "bottom", ["green"], 2), g("s", "shoes", ["red"], 3)],
      "gym",
      30,
    );
    expect(gym.penalty).toBeGreaterThanOrEqual(3.5);
    expect(gym.notes.join(" ")).toContain("loud complementary clash");
  });

  it("sparse 3-piece clash wardrobes still return a least-bad outfit with the clash named (never empty)", () => {
    for (const [wardrobe, occasion, tempC] of [
      [
        [g("t", "top", ["pink"], 2), g("b", "bottom", ["green"], 2), g("s", "shoes", ["white"], 2)],
        "casual",
        14,
      ],
      [
        [g("t", "top", ["teal"], 3), g("b", "bottom", ["red"], 3), g("s", "shoes", ["black"], 3)],
        "date",
        22,
      ],
      [
        [g("t", "top", ["white"], 2), g("b", "bottom", ["green"], 2), g("s", "shoes", ["red"], 3)],
        "gym",
        30,
      ],
    ] as Array<[Garment[], Occasion, number]>) {
      const res = recommend({
        userId: "sparse-clash-probe",
        wardrobe,
        context: {
          occasion,
          mood: "none",
          weather: { tempC, isRaining: false },
          now: Date.UTC(2026, 11, 22),
        },
        prefs: emptyPreference(),
        topK: 3,
      });
      expect(res.outfits.length).toBeGreaterThan(0);
      expect(res.meta.leastBadFallback).toBe(true);
      expect(
        res.outfits[0]!.reasons.some((r) => /loud complementary clash/i.test(r.text)),
      ).toBe(true);
    }
  });
});
