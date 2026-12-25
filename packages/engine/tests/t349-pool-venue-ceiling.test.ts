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

const COTTON = { fabric: { class: "cotton" as const, confidence: 0.9 } };
const DENIM = { fabric: { class: "denim" as const, confidence: 0.9 } };
const WOOL = { fabric: { class: "wool" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };
const KNIT = { fabric: { class: "knit" as const, confidence: 0.9 } };

/**
 * T-349 — batch-11 F-W1: pool 18° venue ceiling. Rows 1 (tailored wool coat
 * + knit scarf + jeans), 40-42 (boxy leather jacket), 67 (jeans) fail
 * preferred; relaxed cotton jacket + shorts/tank/joggers stay clean.
 */
describe("T-349 F-W1 pool venue ceiling", () => {
  const tee = g("t", "top", ["white"], 2, { subtype: "t-shirt", ...COTTON });
  const shorts = g("b", "bottom", ["cream"], 2, { subtype: "shorts", ...COTTON });
  const joggers = g("b2", "bottom", ["grey"], 1, { subtype: "joggers", ...COTTON });
  const jeans = g("b3", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...DENIM });
  const sneakers = g("s", "shoes", ["white"], 2, { subtype: "sneakers", ...LEATHER });
  const sandals = g("s2", "shoes", ["tan"], 2, { subtype: "sandals", ...LEATHER });
  const woolCoat = g("o1", "outerwear", ["tan"], 3, { subtype: "coat", fit: "tailored", ...WOOL });
  const leatherJacket = g("o2", "outerwear", ["brown"], 3, { subtype: "jacket", fit: "boxy", ...LEATHER });
  const cottonJacket = g("o3", "outerwear", ["black"], 2, { subtype: "jacket", fit: "relaxed", ...COTTON });
  const knitScarf = g("a1", "accessory", ["grey"], 2, { subtype: "scarf", ...KNIT });
  const hat = g("a2", "accessory", ["brown"], 2, { subtype: "hat", ...COTTON });

  it("row 1 shape: tailored wool coat + knit scarf + jeans fails pool with note", () => {
    const outfit = [tee, jeans, sneakers, woolCoat, knitScarf];
    expect(tasteCompatible(outfit, "pool", 18)).toBe(false);
    const pen = occasionTastePenalty(outfit, "pool", 18);
    expect(pen.notes).toContain("poolside calls for lighter layers");
    expect(pen.penalty).toBeGreaterThanOrEqual(2.4);
  });

  it("rows 40/41/42 shapes: leather jacket at pool fails preferred", () => {
    expect(tasteCompatible([tee, shorts, sandals, leatherJacket, hat], "pool", 18)).toBe(false);
    expect(tasteCompatible([g("t2", "top", ["cream"], 2, { subtype: "sweater", ...KNIT }), shorts, sneakers, leatherJacket, hat], "pool", 18)).toBe(false);
  });

  it("row 67 shape: jeans at pool fail even with a relaxed cotton jacket", () => {
    expect(tasteCompatible([tee, jeans, sneakers, cottonJacket], "pool", 18)).toBe(false);
  });

  it("relaxed light layers clean (rows 68/69: cotton jacket + shorts/joggers/tank)", () => {
    const tank = g("t3", "top", ["teal"], 1, { subtype: "tank top", ...COTTON });
    expect(tasteCompatible([tee, shorts, sneakers, cottonJacket], "pool", 18)).toBe(true);
    expect(tasteCompatible([tank, joggers, sneakers, cottonJacket], "pool", 18)).toBe(true);
    expect(occasionTastePenalty([tank, joggers, sneakers, cottonJacket], "pool", 18).notes).toEqual([]);
  });

  it("pool-scoped: beach/casual unaffected (wool coat + scarf clean at casual 18°)", () => {
    expect(tasteCompatible([tee, jeans, sneakers, woolCoat, knitScarf], "casual", 18)).toBe(true);
  });

  it("sparse row-1 wardrobe falls back to least-bad with the note", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: [tee, jeans, sneakers, woolCoat, knitScarf],
      context: makeContext({ occasion: "pool", tempC: 18 }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text).toContain("poolside calls for lighter layers");
  });
});
