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

const LINEN = { fabric: { class: "linen" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };
const WOOL = { fabric: { class: "wool" as const, confidence: 0.9 } };

/**
 * T-342 — batch-10 F-V3: all-white/cream linen at a wedding (borderline row
 * 39) — bride's territory. Narrow: every body piece white/cream only; mixed
 * white-top+navy-bottom, white accessories, dark wedding looks stay clean.
 */
describe("T-342 F-V3 wedding all-white/cream body", () => {
  const whiteLinenBlouse = g("t", "top", ["white"], 3, { subtype: "blouse", fit: "relaxed", ...LINEN });
  const creamLinenSkirt = g("b", "bottom", ["cream"], 3, { subtype: "skirt", fit: "relaxed", ...LINEN });
  const tanSandals = g("s", "shoes", ["tan"], 3, { subtype: "sandals", ...LEATHER });
  const tanBag = g("a", "accessory", ["tan"], 2, { subtype: "bag", ...LINEN });
  const row39 = [whiteLinenBlouse, creamLinenSkirt, tanSandals, tanBag];
  const navyTrousers = g("b2", "bottom", ["navy"], 3, { subtype: "trousers", ...WOOL });
  const blackDress = g("d", "dress", ["black"], 4, { subtype: "dress", fit: "tailored", ...WOOL });
  const blackHeels = g("h", "shoes", ["black"], 4, { subtype: "heels" });
  const whiteDress = g("d2", "dress", ["white"], 4, { subtype: "dress", ...LINEN });

  it("row 39 shape (all white/cream linen body) fails clean wedding with note", () => {
    expect(tasteCompatible(row39, "wedding", 28)).toBe(false);
    const pen = occasionTastePenalty(row39, "wedding", 28);
    expect(pen.notes).toContain("white is for the bride");
    expect(pen.penalty).toBeGreaterThanOrEqual(2.0);
  });

  it("all-white dress at wedding fails clean too", () => {
    expect(tasteCompatible([whiteDress, tanSandals], "wedding", 22)).toBe(false);
  });

  it("mixed white top + navy bottom stays clean; black wedding looks stay clean", () => {
    expect(tasteCompatible([whiteLinenBlouse, navyTrousers, blackHeels], "wedding", 22)).toBe(true);
    expect(tasteCompatible([blackDress, blackHeels], "wedding", 22)).toBe(true);
  });

  it("white shoes/accessory with a dark dress stay clean (body-only rule)", () => {
    const whiteBag = g("a2", "accessory", ["white"], 2, { subtype: "bag" });
    expect(tasteCompatible([blackDress, blackHeels, whiteBag], "wedding", 22)).toBe(true);
  });

  it("non-wedding all-white is untouched", () => {
    expect(tasteCompatible([whiteLinenBlouse, creamLinenSkirt, tanSandals], "casual", 22)).toBe(true);
  });

  it("sparse row-39 wardrobe falls back to least-bad with the note", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: row39,
      context: makeContext({ occasion: "wedding", tempC: 28 }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text).toContain("white is for the bride");
  });
});
