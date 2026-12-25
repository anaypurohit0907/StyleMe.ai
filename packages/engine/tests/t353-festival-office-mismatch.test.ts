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
 * T-353 — batch-11 F-W5: festival 16° rain vibe/formality clash (row 5).
 * Tailored wool coat + loafers + slim wool skirt fails preferred; festival
 * clean rows 6-7 (jeans / sneakers anchors) and 47-49/73-75 (leather/cotton
 * jackets, boots/sneakers) stay clean.
 */
describe("T-353 F-W5 festival office-core mismatch", () => {
  const tee = g("t", "top", ["white"], 2, { subtype: "t-shirt", ...COTTON });
  const sweater = g("t2", "top", ["black"], 3, { subtype: "sweater", fit: "slim", ...KNIT });
  const skirt = g("b", "bottom", ["black"], 3, { subtype: "skirt", fit: "slim", ...WOOL });
  const jeans = g("b2", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...DENIM });
  const joggers = g("b3", "bottom", ["grey"], 1, { subtype: "joggers", fit: "relaxed", ...COTTON });
  const leggings = g("b4", "bottom", ["black"], 1, { subtype: "leggings", fit: "skin-tight", ...KNIT });
  const cottonSkirt = g("b5", "bottom", ["green"], 2, { subtype: "skirt", fit: "relaxed", ...COTTON });
  const loafers = g("s", "shoes", ["black"], 3, { subtype: "loafers", ...LEATHER });
  const sneakers = g("s2", "shoes", ["white"], 2, { subtype: "sneakers", ...LEATHER });
  const boots = g("s3", "shoes", ["brown"], 3, { subtype: "boot", ...LEATHER });
  const tailoredCoat = g("o", "outerwear", ["tan"], 3, { subtype: "coat", fit: "tailored", ...WOOL });
  const leatherJacket = g("o2", "outerwear", ["brown"], 3, { subtype: "jacket", fit: "boxy", ...LEATHER });
  const cottonJacket = g("o3", "outerwear", ["black"], 2, { subtype: "jacket", fit: "relaxed", ...COTTON });
  const scarf = g("a", "accessory", ["grey"], 2, { subtype: "scarf", ...KNIT });
  const hat = g("a2", "accessory", ["brown"], 2, { subtype: "hat", ...COTTON });
  const bag = g("a3", "accessory", ["grey"], 2, { subtype: "bag", ...COTTON });

  it("row 5 shape: tailored wool coat + loafers + wool skirt fails festival preferred with note", () => {
    const outfit = [tee, skirt, loafers, tailoredCoat, scarf];
    expect(tasteCompatible(outfit, "festival", 16, true)).toBe(false);
    const pen = occasionTastePenalty(outfit, "festival", 16);
    expect(pen.notes).toContain("too formal for a festival");
    expect(pen.penalty).toBeGreaterThanOrEqual(2.0);
  });

  it("rows 6/7 shapes: tailored coat + jeans stay clean (sneakers or loafers anchor)", () => {
    const row6 = [sweater, jeans, sneakers, tailoredCoat, scarf];
    const row7 = [sweater, jeans, loafers, tailoredCoat, scarf];
    expect(tasteCompatible(row6, "festival", 16, true)).toBe(true);
    expect(tasteCompatible(row7, "festival", 16, true)).toBe(true);
    expect(occasionTastePenalty(row6, "festival", 16).notes).not.toContain("too formal for a festival");
    expect(occasionTastePenalty(row7, "festival", 16).notes).not.toContain("too formal for a festival");
  });

  it("rows 47-49/73-75 shapes: leather/cotton jackets + boots/sneakers stay clean", () => {
    expect(tasteCompatible([tee, cottonSkirt, boots, leatherJacket, hat], "festival", 16, true)).toBe(true);
    expect(tasteCompatible([tee, jeans, boots, leatherJacket, hat], "festival", 16, true)).toBe(true);
    expect(tasteCompatible([tee, joggers, sneakers, cottonJacket, bag], "festival", 16, true)).toBe(true);
    expect(tasteCompatible([sweater, leggings, sneakers, cottonJacket, bag], "festival", 16, true)).toBe(true);
  });

  it("festival-scoped: row-5 outfit elsewhere has no festival note", () => {
    const outfit = [tee, skirt, loafers, tailoredCoat, scarf];
    expect(occasionTastePenalty(outfit, "casual", 16).notes).not.toContain("too formal for a festival");
    expect(tasteCompatible(outfit, "casual", 16)).toBe(true);
  });

  it("sparse row-5-only wardrobe falls back to least-bad with the note", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: [tee, skirt, loafers, tailoredCoat, scarf],
      context: makeContext({ occasion: "festival", tempC: 16, weather: { isRaining: true, tempC: 16 } }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text).toContain("too formal for a festival");
  });
});
