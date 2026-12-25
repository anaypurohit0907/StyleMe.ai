import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";
import { accessoryOccasionAllowed, occasionTastePenalty } from "../src/rules";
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
const WOOL = { fabric: { class: "wool" as const, confidence: 0.9 } };
const KNIT = { fabric: { class: "knit" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };
const CHIFFON = { fabric: { class: "chiffon" as const, confidence: 0.9 } };

/**
 * T-331 — batch-09 F-U1: work-from-home aliases stay-home (dominant 9 downs).
 * Rows 4/5/6/22/23/41/60/61/62 WFH 21° allowed heels/loafers/boots/leather
 * accessories/velvet; WFH now shares the stay-home comfort ceiling.
 */
describe("T-331 F-U1 work-from-home stay-home alias", () => {
  const navyBlouse = g("t1", "top", ["navy"], 3, { subtype: "blouse", ...COTTON });
  const woolTrousers = g("b1", "bottom", ["grey"], 3, { subtype: "trousers", fit: "wide-leg", ...WOOL });
  const navySkirtF4 = g("b2", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...WOOL });
  const loafers = g("s1", "shoes", ["black"], 3, { subtype: "loafers", ...LEATHER });
  const heels = g("s2", "shoes", ["black"], 4, { subtype: "heels" });
  const boots = g("s3", "shoes", ["black"], 3, { subtype: "boot", ...LEATHER });
  const sneakers = g("s4", "shoes", ["white"], 2, { subtype: "sneakers", ...COTTON });
  const belt = g("a1", "accessory", ["brown"], 3, { subtype: "belt", ...LEATHER });
  const bag = g("a2", "accessory", ["black"], 3, { subtype: "bag", ...LEATHER });
  const hat = g("a3", "accessory", ["cream"], 2, { subtype: "hat", ...COTTON });
  const scarf = g("a4", "accessory", ["grey"], 2, { subtype: "scarf", ...KNIT });
  const knitSweater = g("t2", "top", ["grey"], 2, { subtype: "sweater", fit: "relaxed", ...KNIT });
  const joggers = g("b3", "bottom", ["black"], 2, { subtype: "joggers", ...COTTON });
  const velvetTop = g("t3", "top", ["red"], 3, { subtype: "sweater", fit: "skin-tight", fabric: { class: "velvet" as const, confidence: 0.9 } });
  const velvetTrousers = g("b4", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", fabric: { class: "velvet" as const, confidence: 0.9 } });
  const chiffonDress = g("d1", "dress", ["pink"], 3, { subtype: "dress", fit: "relaxed", ...CHIFFON });

  it("row 4/6 shape: blouse + wool trousers + loafers fails WFH with staying-in note", () => {
    const outfit = [navyBlouse, woolTrousers, loafers, belt];
    expect(tasteCompatible(outfit, "work-from-home", 21)).toBe(false);
    const pen = occasionTastePenalty(outfit, "work-from-home", 21);
    expect(pen.notes).toContain("too dressed up for staying in");
  });

  it("row 5 shape: heels at WFH fail; row 22/23/41 boots fail with boots note", () => {
    expect(tasteCompatible([navyBlouse, navySkirtF4, heels], "work-from-home", 21)).toBe(false);
    const bootsOutfit = [knitSweater, joggers, boots];
    expect(tasteCompatible(bootsOutfit, "work-from-home", 21)).toBe(false);
    expect(occasionTastePenalty(bootsOutfit, "work-from-home", 21).notes).toContain("boots aren't for staying in");
  });

  it("row 60/61/62 shapes: chiffon dress / velvet body fail WFH comfort ceiling", () => {
    expect(tasteCompatible([chiffonDress, g("s5", "shoes", ["tan"], 3, { subtype: "sandals", ...LEATHER }), bag], "work-from-home", 21)).toBe(false);
    expect(tasteCompatible([chiffonDress, heels, bag], "work-from-home", 21)).toBe(false);
    expect(tasteCompatible([velvetTop, velvetTrousers, boots, bag], "work-from-home", 21)).toBe(false);
  });

  it("WFH clean loungewear: knit sweater + joggers + sneakers passes", () => {
    expect(tasteCompatible([knitSweater, joggers, sneakers], "work-from-home", 21)).toBe(true);
    expect(occasionTastePenalty([knitSweater, joggers, sneakers], "work-from-home", 21).notes).toEqual([]);
  });

  it("accessories are skipped at WFH (bag/belt/hat/scarf) like stay-home", () => {
    for (const acc of [belt, bag, hat, scarf]) {
      expect(accessoryOccasionAllowed(acc, "work-from-home")).toBe(false);
    }
    expect(accessoryOccasionAllowed(bag, "office")).toBe(true);
  });

  it("stay-home behavior unchanged (boots still fail with boots note)", () => {
    const outfit = [knitSweater, woolTrousers, boots];
    expect(tasteCompatible(outfit, "stay-home", 21)).toBe(false);
    expect(occasionTastePenalty(outfit, "stay-home", 21).notes).toContain("boots aren't for staying in");
  });

  it("sparse WFH wardrobe falls back to least-bad with the staying-in note", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: [navyBlouse, woolTrousers, loafers],
      context: makeContext({ occasion: "work-from-home", tempC: 21 }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text).toContain("too dressed up for staying in");
  });
});
