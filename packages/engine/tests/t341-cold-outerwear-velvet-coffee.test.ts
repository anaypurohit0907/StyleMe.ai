import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";
import { occasionTastePenalty, weatherRule } from "../src/rules";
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

const VELVET = { fabric: { class: "velvet" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };
const WOOL = { fabric: { class: "wool" as const, confidence: 0.9 } };
const COTTON = { fabric: { class: "cotton" as const, confidence: 0.9 } };

/**
 * T-341 — batch-10 F-V2: coffee 8° rows 73/74.
 * 73: velvet dress + heels + bag, NO outerwear → fails via velvet coffee
 * scope + cold no-coat gate; 74: velvet top + velvet trousers + heels +
 * leather jacket → fails via velvet coffee scope; cold coat outfit clean.
 */
describe("T-341 F-V2 cold outerwear + daytime velvet coffee", () => {
  const velvetDress = g("d", "dress", ["black"], 4, { subtype: "dress", fit: "tailored", ...VELVET });
  const velvetTop = g("t", "top", ["red"], 3, { subtype: "sweater", fit: "skin-tight", ...VELVET });
  const velvetTrousers = g("b", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...VELVET });
  const heels = g("s", "shoes", ["black"], 4, { subtype: "heels" });
  const bag = g("a", "accessory", ["black"], 3, { subtype: "bag", ...LEATHER });
  const leatherJacket = g("o", "outerwear", ["red"], 3, { subtype: "jacket", fit: "slim", ...LEATHER });
  const woolSweater = g("ws", "top", ["grey"], 3, { subtype: "sweater", ...WOOL });
  const woolTrousers = g("wb", "bottom", ["grey"], 3, { subtype: "trousers", ...WOOL });
  const woolCoat = g("wc", "outerwear", ["navy"], 4, { subtype: "coat", ...WOOL });
  const sneakers = g("sn", "shoes", ["white"], 2, { subtype: "sneakers", ...COTTON });

  it("row 73 shape: velvet dress + heels + bag, no coat at coffee 8° fails with both notes", () => {
    const outfit = [velvetDress, heels, bag];
    expect(tasteCompatible(outfit, "coffee", 8, false)).toBe(false);
    const pen = occasionTastePenalty(outfit, "coffee", 8, true);
    expect(pen.notes).toContain("velvet reads too dressy for daytime");
    expect(pen.notes).toContain("no coat for the cold");
  });

  it("row 74 shape: velvet top+trousers+heels with leather jacket at coffee 8° still demoted by velvet scope", () => {
    const outfit = [velvetTop, velvetTrousers, heels, leatherJacket, bag];
    expect(tasteCompatible(outfit, "coffee", 8, false)).toBe(false);
    expect(occasionTastePenalty(outfit, "coffee", 8).notes).toContain("velvet reads too dressy for daytime");
  });

  it("cold coat outfit clean: wool sweater + trousers + coat + sneakers at coffee 8°", () => {
    expect(tasteCompatible([woolSweater, woolTrousers, woolCoat, sneakers], "coffee", 8, false)).toBe(true);
  });

  it("non-velvet no-coat at dry 8° fails via cold outerwear gate with the no-coat note", () => {
    const outfit = [woolSweater, woolTrousers, sneakers];
    expect(tasteCompatible(outfit, "casual", 8, false)).toBe(false);
    expect(occasionTastePenalty(outfit, "casual", 8, true).notes).toContain("no coat for the cold");
  });

  it("band: 10° dry no-coat clean; rain 8° not gated by the dry no-coat rule", () => {
    expect(tasteCompatible([woolSweater, woolTrousers, sneakers], "casual", 10, false)).toBe(true);
    expect(tasteCompatible([woolSweater, woolTrousers, sneakers], "casual", 8, true)).toBe(true);
  });

  it("T-344: rainy 5–9° gets rain-cover note only, no cold note in normal or least-bad pass", () => {
    const outfit = [woolSweater, woolTrousers, sneakers];
    expect(occasionTastePenalty(outfit, "casual", 8, false, true).notes).not.toContain("no coat for the cold");
    expect(occasionTastePenalty(outfit, "casual", 8, true, true).notes).not.toContain("no coat for the cold");
    // Dry least-bad still gets the cold note; normal pass dry doesn't score it.
    expect(occasionTastePenalty(outfit, "casual", 8, true, false).notes).toContain("no coat for the cold");
    expect(occasionTastePenalty(outfit, "casual", 8, false, false).notes).not.toContain("no coat for the cold");
    // Rain cover note comes from weatherRule (rain-once).
    const wet = weatherRule(outfit, { context: makeContext({ occasion: "casual", tempC: 8, isRaining: true }) } as never);
    expect(wet.text.toLowerCase()).toContain("no cover for the rain");
    expect(wet.text.toLowerCase()).not.toContain("no coat for the cold");
  });

  it("sparse row-73 wardrobe falls back to least-bad with the notes", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: [velvetDress, heels, bag],
      context: makeContext({ occasion: "coffee", tempC: 8, isRaining: false }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text).toContain("velvet reads too dressy for daytime");
  });
});
