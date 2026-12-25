import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";
import { weatherRule } from "../src/rules";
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
const KNIT = { fabric: { class: "knit" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };
const LINEN = { fabric: { class: "linen" as const, confidence: 0.9 } };
const CHIFFON = { fabric: { class: "chiffon" as const, confidence: 0.9 } };
const LACE = { fabric: { class: "lace" as const, confidence: 0.9 } };
const DENIM = { fabric: { class: "denim" as const, confidence: 0.9 } };

/**
 * T-360 — mega F-Y3: Mega Coastal row 109 (rainy-day 10° rain, knit sweater +
 * cotton skirt + boot + hat, no outerwear) plus the same milder pattern in
 * borderlines 92/99/119/120/141/153 at 16–18° rain. Cool rain (10–18°) now
 * requires an outerwear layer; warm rain stays soft.
 */
describe("T-360 F-Y3 cool-rain missing outerwear", () => {
  const sweater = g("t", "top", ["cream"], 3, { subtype: "sweater", fit: "relaxed", ...KNIT });
  const skirt = g("b", "bottom", ["pink"], 2, { subtype: "skirt", fit: "relaxed", ...COTTON });
  const tank = g("t2", "top", ["white"], 1, { subtype: "tank top", ...COTTON });
  const tee = g("t3", "top", ["black"], 2, { subtype: "t-shirt", ...COTTON });
  const joggers = g("b2", "bottom", ["black"], 1, { subtype: "joggers", fit: "relaxed", ...COTTON });
  const jeans = g("b3", "bottom", ["black"], 2, { subtype: "jeans", ...DENIM });
  const linenDress = g("d1", "dress", ["white"], 2, { fit: "relaxed", ...LINEN });
  const chiffonDress = g("d2", "dress", ["pink"], 3, { fit: "relaxed", ...CHIFFON });
  const laceBlouse = g("t4", "top", ["black"], 4, { fit: "slim", ...LACE });
  const boot = g("s", "shoes", ["brown"], 3, { subtype: "boot", ...LEATHER });
  const sneakers = g("s2", "shoes", ["white"], 2, { subtype: "sneakers", ...LEATHER });
  const hat = g("a", "accessory", ["cream"], 2, { subtype: "hat", ...COTTON });
  const bag = g("a2", "accessory", ["black"], 3, { subtype: "bag", ...LEATHER });
  const jacket = g("o", "outerwear", ["brown"], 3, { subtype: "jacket", fit: "relaxed", ...COTTON });
  const coat = g("o2", "outerwear", ["tan"], 3, { subtype: "coat", ...LEATHER });

  it("row 109 shape: rainy-day 10° rain without outerwear fails preferred + no-cover note", () => {
    const row109 = [sweater, skirt, boot, hat];
    expect(tasteCompatible(row109, "rainy-day", 10, true)).toBe(false);
    const wr = weatherRule(row109, {
      context: makeContext({ occasion: "rainy-day", tempC: 10, isRaining: true }),
    } as never);
    expect(wr.text.toLowerCase()).toContain("no cover for the rain");
  });

  it("a coat or jacket makes row 109 clean in cool rain", () => {
    expect(tasteCompatible([sweater, skirt, boot, hat, jacket], "rainy-day", 10, true)).toBe(true);
    expect(tasteCompatible([sweater, skirt, boot, hat, coat], "rainy-day", 10, true)).toBe(true);
  });

  it("borderline shapes 92/99/119/120/141/153 fail at 16–18° rain", () => {
    // 92: casual-friday 18° linen dress + boot + hat
    expect(tasteCompatible([linenDress, boot, hat], "casual-friday", 18, true)).toBe(false);
    // 99: festival 16° tank + cotton skirt + boot + hat
    expect(tasteCompatible([tank, skirt, boot, hat], "festival", 16, true)).toBe(false);
    // 119: casual-friday 18° chiffon dress + boot + bag
    expect(tasteCompatible([chiffonDress, boot, bag], "casual-friday", 18, true)).toBe(false);
    // 120: casual-friday 18° lace blouse + jeans + boot + bag
    expect(tasteCompatible([laceBlouse, jeans, boot, bag], "casual-friday", 18, true)).toBe(false);
    // 141: casual-friday 18° tee + joggers + boot + hat
    expect(tasteCompatible([tee, joggers, boot, hat], "casual-friday", 18, true)).toBe(false);
    // 153: festival 16° tee + joggers + sneakers + hat
    expect(tasteCompatible([tee, joggers, sneakers, hat], "festival", 16, true)).toBe(false);
  });

  it("band edges: 9° / 19° / warm rain 24° / dry stay clean (T-322 hot-rain softness kept)", () => {
    expect(tasteCompatible([sweater, skirt, boot, hat], "rainy-day", 9, true)).toBe(true);
    expect(tasteCompatible([sweater, skirt, boot, hat], "rainy-day", 19, true)).toBe(true);
    expect(tasteCompatible([tee, joggers, sneakers, hat], "rainy-day", 24, true)).toBe(true);
    expect(tasteCompatible([sweater, skirt, boot, hat], "rainy-day", 10, false)).toBe(true);
  });

  it("sparse row-109 wardrobe falls back to least-bad with the no-cover note", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: [sweater, skirt, boot, hat],
      context: makeContext({ occasion: "rainy-day", tempC: 10, isRaining: true }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ").toLowerCase();
    expect(text).toContain("no cover for the rain");
  });
});
