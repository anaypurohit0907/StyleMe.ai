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
const KNIT = { fabric: { class: "knit" as const, confidence: 0.9 } };
const WOOL = { fabric: { class: "wool" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };
const CANVAS = { fabric: { class: "canvas" as const, confidence: 0.9 } };
const LEATHER_LOW = { fabric: { class: "leather" as const, confidence: 0.5 } };

/**
 * T-351 — batch-11 F-W3: stay-home 10° rows 11/12/13 (tailored tan wool coat
 * + white leather sneakers indoors). A tailored or wool coat and confident
 * leather/suede sneakers are outdoor wear at home → least-bad with honest
 * notes; relaxed cotton jackets + canvas sneakers/sweaters stay clean.
 */
describe("T-351 F-W3 stay-home outdoor wear", () => {
  const sweater = g("t1", "top", ["black"], 3, { subtype: "sweater", fit: "relaxed", ...KNIT });
  const tee = g("t2", "top", ["white"], 2, { subtype: "t-shirt", ...COTTON });
  const jeans = g("b1", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed" });
  const woolSkirt = g("b2", "bottom", ["black"], 3, { subtype: "skirt", fit: "slim", ...WOOL });
  const joggers = g("b3", "bottom", ["grey"], 1, { subtype: "joggers", ...COTTON });
  const woolCoat = g("o1", "outerwear", ["tan"], 3, { subtype: "coat", fit: "tailored", ...WOOL });
  const cottonJacket = g("o2", "outerwear", ["black"], 2, { subtype: "jacket", ...COTTON });
  const leatherSneakers = g("s1", "shoes", ["white"], 2, { subtype: "sneakers", ...LEATHER });
  const canvasSneakers = g("s2", "shoes", ["white"], 2, { subtype: "sneakers", ...CANVAS });
  // Legacy fabric-less sneakers — no confident fabric read (coldFabricMismatch
  // and this gate both no-op; matches T-305's sparse legacy-sneaker path).
  const plainSneakers = g("s4", "shoes", ["white"], 2, { subtype: "sneakers" });
  const lowConfLeather = g("s3", "shoes", ["white"], 2, { subtype: "sneakers", ...LEATHER_LOW });
  const knitScarf = g("a1", "accessory", ["grey"], 2, { subtype: "scarf", ...KNIT });

  it("row 11 shape (sweater + jeans + leather sneakers + wool coat) fails clean stay-home with both notes", () => {
    const outfit = [sweater, jeans, leatherSneakers, woolCoat, knitScarf];
    expect(tasteCompatible(outfit, "stay-home", 10)).toBe(false);
    const pen = occasionTastePenalty(outfit, "stay-home", 10);
    expect(pen.notes).toContain("a coat isn't for staying in");
    expect(pen.notes).toContain("leather sneakers aren't for staying in");
  });

  it("row 12 shape (tee + wool skirt + leather sneakers + wool coat) fails clean", () => {
    const outfit = [tee, woolSkirt, leatherSneakers, woolCoat];
    expect(tasteCompatible(outfit, "stay-home", 10)).toBe(false);
    const pen = occasionTastePenalty(outfit, "stay-home", 10);
    expect(pen.notes).toContain("a coat isn't for staying in");
    expect(pen.notes).toContain("leather sneakers aren't for staying in");
  });

  it("row 13 shape (tee + jeans + leather sneakers + wool coat) fails clean", () => {
    const outfit = [tee, jeans, leatherSneakers, woolCoat];
    expect(tasteCompatible(outfit, "stay-home", 10)).toBe(false);
  });

  it("relaxed cotton jacket + plain sneakers stay clean at 10° (rows 79-81 relaxed family)", () => {
    // Canvas sneakers at 10° are demoted by T-229 coldFabricMismatch
    // regardless of stay-home — the clean indoor case uses the legacy
    // fabric-less sneaker path.
    const outfit = [tee, jeans, plainSneakers, cottonJacket];
    expect(tasteCompatible(outfit, "stay-home", 10)).toBe(true);
    const pen = occasionTastePenalty(outfit, "stay-home", 10);
    expect(pen.notes).not.toContain("a coat isn't for staying in");
    expect(pen.notes).not.toContain("leather sneakers aren't for staying in");
  });

  it("canvas sneakers stay clean indoors at warm temps (cold gate is <12°)", () => {
    const outfit = [tee, jeans, canvasSneakers, cottonJacket];
    expect(tasteCompatible(outfit, "stay-home", 20)).toBe(true);
    expect(occasionTastePenalty(outfit, "stay-home", 20).notes).not.toContain(
      "leather sneakers aren't for staying in",
    );
  });

  it("sweater + joggers + plain sneakers stay clean indoors", () => {
    const outfit = [sweater, joggers, plainSneakers];
    expect(tasteCompatible(outfit, "stay-home", 10)).toBe(true);
  });

  it("sick-day and work-from-home share the home-family gate in the cold band", () => {
    const outfit = [tee, jeans, leatherSneakers, woolCoat];
    expect(tasteCompatible(outfit, "sick-day", 10)).toBe(false);
    expect(tasteCompatible(outfit, "work-from-home", 10)).toBe(false);
  });

  it("leather sneakers at 20°+ stay clean (Anay-verified batch-09 WFH / batch-10 sick-day rows)", () => {
    expect(tasteCompatible([tee, jeans, leatherSneakers], "sick-day", 20)).toBe(true);
    expect(tasteCompatible([tee, jeans, leatherSneakers], "work-from-home", 21)).toBe(true);
    expect(tasteCompatible([tee, jeans, leatherSneakers, woolCoat], "stay-home", 20)).toBe(true);
  });

  it("same coat + leather sneakers are fine outside the home family", () => {
    const outfit = [tee, jeans, leatherSneakers, woolCoat];
    expect(tasteCompatible(outfit, "casual", 10)).toBe(true);
  });

  it("leather sneakers under the confident-read gate stay clean", () => {
    const outfit = [tee, jeans, lowConfLeather, woolCoat];
    // low-confidence leather read does not trip the sneaker gate (coat still does)
    expect(tasteCompatible(outfit, "stay-home", 10)).toBe(false);
    expect(tasteCompatible([tee, jeans, lowConfLeather], "stay-home", 10)).toBe(true);
  });

  it("sparse stay-home wardrobe still falls back to least-bad with the notes", () => {
    const res = recommend({
      userId: "u1",
      prefs: emptyPreference(),
      wardrobe: [tee, jeans, leatherSneakers, woolCoat],
      context: makeContext({ occasion: "stay-home", tempC: 10 }),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text).toContain("a coat isn't for staying in");
  });
});
