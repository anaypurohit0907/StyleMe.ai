import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";
import { occasionTastePenalty } from "../src/rules";
import { makeContext } from "./helpers";

function g(
  id: string,
  slot: GarmentAttrs["slot"],
  colors: GarmentAttrs["colors"],
  formality: number,
  over: Partial<GarmentAttrs> = {},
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
      ...over,
    },
    status: "available",
    photoRef: `local://${id}`,
    addedAt: Date.UTC(2026, 11, 1),
  };
}

const KNIT = { fabric: { class: "knit" as const, confidence: 0.9 } };
const COTTON = { fabric: { class: "cotton" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };
const DENIM = { fabric: { class: "denim" as const, confidence: 0.9 } };

/**
 * T-356 — batch-12 F-X1: date 16° rain rows 36/37 (knit sweater + leggings /
 * joggers + leather sneakers, no jacket) were clean. Two fixes:
 *  1. date-family cool rain (10–18°) without outerwear fails preferred,
 *     any body fabric (T-322 keeps its light-fabric scope elsewhere);
 *  2. leggings/joggers bottoms at date/date-night route to least-bad below
 *     the T-332 warm-date ceiling.
 */
describe("T-356 F-X1 date rain no-outerwear + date athleisure", () => {
  const sweater = g("t1", "top", ["cream"], 2, { subtype: "sweater", fit: "relaxed", ...KNIT });
  const leggings = g("b1", "bottom", ["black"], 1, { subtype: "leggings", fit: "skin-tight", ...KNIT });
  const joggers = g("b2", "bottom", ["grey"], 1, { subtype: "joggers", ...COTTON });
  const jeans = g("b3", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...DENIM });
  const sneakers = g("s1", "shoes", ["black"], 1, { subtype: "sneakers", ...LEATHER });
  const boots = g("s2", "shoes", ["brown"], 3, { subtype: "boot", ...LEATHER });
  const jacket = g("o1", "outerwear", ["navy"], 3, { subtype: "jacket", ...LEATHER });
  const bag = g("a1", "accessory", ["tan"], 2, { subtype: "bag", ...COTTON });

  it("row 36 shape (sweater + leggings + sneakers, no jacket) fails clean date 16° rain", () => {
    const outfit = [sweater, leggings, sneakers, bag];
    expect(tasteCompatible(outfit, "date", 16, true)).toBe(false);
  });

  it("row 37 shape (sweater + joggers + sneakers, no jacket) fails clean date 16° rain", () => {
    const outfit = [sweater, joggers, sneakers, bag];
    expect(tasteCompatible(outfit, "date", 16, true)).toBe(false);
    const pen = occasionTastePenalty(outfit, "date", 16, true, true);
    expect(pen.notes).toContain("too athletic for a date");
  });

  it("dry 23° joggers stay clean — T-332 held boundary (gate is rain-coupled)", () => {
    const outfit = [sweater, joggers, sneakers, jacket];
    expect(tasteCompatible(outfit, "date", 23, false)).toBe(true);
    expect(occasionTastePenalty(outfit, "date", 23, false).notes).not.toContain(
      "too athletic for a date",
    );
  });

  it("date 16° rain with a real jacket + proper footwear is clean", () => {
    const outfit = [sweater, jeans, boots, jacket, bag];
    expect(tasteCompatible(outfit, "date", 16, true)).toBe(true);
    const pen = occasionTastePenalty(outfit, "date", 16, true);
    expect(pen.notes).not.toContain("too athletic for a date");
  });

  it("warm-date (≥24°) athleisure is T-332's job — no double demotion", () => {
    const outfit = [sweater, joggers, sneakers];
    expect(tasteCompatible(outfit, "date", 24, false)).toBe(false);
    const pen = occasionTastePenalty(outfit, "date", 24, false);
    expect(pen.notes).not.toContain("too athletic for a date");
  });

  it("post-T-360 band-wide contract: cotton body + no outerwear at cool rain fails preferred; jacketed stays clean", () => {
    const cottonDress = g("d1", "dress", ["white"], 2, { subtype: "dress", ...COTTON });
    const jacket = g("j1", "outerwear", ["navy"], 3, { subtype: "jacket", ...COTTON });
    expect(tasteCompatible([cottonDress, boots, bag], "coffee", 15, true)).toBe(false);
    expect(tasteCompatible([cottonDress, boots, bag, jacket], "coffee", 15, true)).toBe(true);
  });

  it("date family at ≥18° warm rain without outerwear stays clean (band scoped)", () => {
    const outfit = [sweater, jeans, sneakers, bag];
    expect(tasteCompatible(outfit, "date", 20, true)).toBe(true);
  });

  it("sparse row-36 wardrobe still falls back to least-bad with honest notes", () => {
    const res = recommend({
      userId: "u1",
      prefs: emptyPreference(),
      wardrobe: [sweater, leggings, sneakers, bag],
      context: makeContext({ occasion: "date", tempC: 16, isRaining: true }),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text.toLowerCase()).toContain("no cover for the rain");
    expect(text).toContain("too athletic for a date");
  });
});
