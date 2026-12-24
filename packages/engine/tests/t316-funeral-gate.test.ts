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
    addedAt: Date.UTC(2026, 10, 1),
  };
}

const FAB = (cls: "wool" | "silk" | "chiffon" | "leather" | "cotton") =>
  ({ fabric: { class: cls, confidence: 0.9 } }) as Partial<GarmentAttrs>;

/**
 * T-316 — batch-06 F-S1 funeral gate.
 * Rows 65/66: pink chiffon / green floral silk + sandals at 12° funeral are
 * gated to least-bad with honest notes; black/neutral funeral stays clean.
 */
describe("T-316 F-S1 funeral color/fabric/footwear gate", () => {
  const blackBlazer = g("bl", "outerwear", ["black"], 4, { subtype: "blazer", fit: "tailored", ...FAB("wool") });
  const blackBag = g("bg", "accessory", ["black"], 3, { subtype: "bag", ...FAB("leather") });
  const blackHeels = g("hl", "shoes", ["black"], 4, { subtype: "heels" });
  const tanSandals = g("sd", "shoes", ["tan"], 3, { subtype: "sandals", ...FAB("leather") });
  const blackBoots = g("bt", "shoes", ["black"], 4, { subtype: "boot", ...FAB("leather") });

  // Row 65 shape: pink chiffon dress + black heels + black wool blazer + bag
  const pinkChiffonDress = g("pk", "dress", ["pink"], 3, {
    subtype: "dress",
    fit: "relaxed",
    ...FAB("chiffon"),
  });
  // Row 66 shape: green floral silk dress + tan sandals + black blazer + bag
  const greenFloralDress = g("gr", "dress", ["green"], 4, {
    subtype: "dress",
    fit: "slim",
    pattern: "floral",
    ...FAB("silk"),
  });
  // Neutral funeral: black wool dress + black boots + black wool coat + bag
  const blackWoolDress = g("bw", "dress", ["black"], 4, {
    subtype: "dress",
    fit: "tailored",
    ...FAB("wool"),
  });
  const blackWoolCoat = g("co", "outerwear", ["black"], 4, { subtype: "coat", fit: "tailored", ...FAB("wool") });

  it("row 65 pink chiffon dress + black blazer fails clean funeral", () => {
    const outfit = [pinkChiffonDress, blackHeels, blackBlazer, blackBag];
    expect(tasteCompatible(outfit, "funeral", 12)).toBe(false);
    const pen = occasionTastePenalty(outfit, "funeral", 12);
    expect(pen.notes).toContain("too bright for a funeral");
    expect(pen.penalty).toBeGreaterThanOrEqual(2.4);
  });

  it("row 66 green floral silk dress + sandals fails clean funeral with both notes", () => {
    const outfit = [greenFloralDress, tanSandals, blackBlazer, blackBag];
    expect(tasteCompatible(outfit, "funeral", 12)).toBe(false);
    const pen = occasionTastePenalty(outfit, "funeral", 12);
    expect(pen.notes).toContain("too bright for a funeral");
    expect(pen.notes).toContain("sandals don't belong at a funeral");
    expect(pen.penalty).toBeGreaterThanOrEqual(3.8);
  });

  it("black/neutral funeral stays clean (black dress + boots + wool coat)", () => {
    const outfit = [blackWoolDress, blackBoots, blackWoolCoat, blackBag];
    expect(tasteCompatible(outfit, "funeral", 12)).toBe(true);
    expect(occasionTastePenalty(outfit, "funeral", 12).notes).toEqual([]);
  });

  it("navy/brown/grey muted funeral body and closed heels stay clean", () => {
    const navyDress = g("nv", "dress", ["navy"], 4, { subtype: "dress", fit: "tailored", ...FAB("wool") });
    const brownCoat = g("bc", "outerwear", ["brown"], 4, { subtype: "coat", ...FAB("wool") });
    expect(tasteCompatible([navyDress, blackHeels, brownCoat, blackBag], "funeral", 12)).toBe(true);
  });

  it("floral pattern on a neutral dress still fails clean funeral", () => {
    const blackFloral = g("bf", "dress", ["black"], 4, {
      subtype: "dress",
      pattern: "floral",
      ...FAB("silk"),
    });
    expect(tasteCompatible([blackFloral, blackHeels, blackBlazer, blackBag], "funeral", 12)).toBe(false);
    expect(occasionTastePenalty([blackFloral, blackHeels, blackBlazer, blackBag], "funeral", 12).notes).toContain(
      "too bright for a funeral",
    );
  });

  it("sandals alone at funeral fail clean even in neutral colors", () => {
    const outfit = [blackWoolDress, tanSandals, blackWoolCoat, blackBag];
    expect(tasteCompatible(outfit, "funeral", 12)).toBe(false);
    const pen = occasionTastePenalty(outfit, "funeral", 12);
    expect(pen.notes).toEqual(["sandals don't belong at a funeral"]);
    expect(pen.penalty).toBeGreaterThanOrEqual(1.4);
  });

  it("gate is funeral-scoped — pink/floral/sandals stay clean at a wedding", () => {
    expect(tasteCompatible([pinkChiffonDress, blackHeels, blackBlazer, blackBag], "wedding", 22)).toBe(true);
    expect(tasteCompatible([blackWoolDress, tanSandals, blackWoolCoat, blackBag], "wedding", 22)).toBe(true);
  });

  it("sparse bright funeral wardrobe falls back to least-bad with the honest notes", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: [greenFloralDress, tanSandals, blackBlazer, blackBag],
      context: makeContext({ occasion: "funeral", tempC: 12 }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text).toContain("too bright for a funeral");
    // Both notes rank the least-bad pool (formalityRule surfaces notes[0]).
    expect(occasionTastePenalty(res.outfits[0]!.garmentIds.map((id) => [greenFloralDress, tanSandals, blackBlazer, blackBag].find((x) => x.id === id)!), "funeral", 12).notes).toContain(
      "sandals don't belong at a funeral",
    );
  });
});
