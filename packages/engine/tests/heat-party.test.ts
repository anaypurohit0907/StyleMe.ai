/**
 * T-084 — oracle batch-01 verdicts as engine regression tests.
 *
 * Every fixture mirrors an outfit Anay thumbed down (or its borderline),
 * with the attrs the engine saw. Consensus redesign (Onyx tally: Wren +
 * Sable): heat×formality violations are heavy penalties through scoring,
 * not candidate rejection ("shouldn't recommend" ≠ "must never exist");
 * the party floor stays hard on body + shoes (Sable: the #10/#11/#32
 * reasoning named the shoes). F-O5 keeps the autumnal damp.
 */
import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { recommend } from "../src";
import { occasionCompatible, heatFormalityPenalty, weatherRule } from "../src/rules";
import { makeContext } from "./helpers";

function item(id: string, over: Partial<GarmentAttrs>): Garment {
  return {
    id,
    attrs: {
      slot: "top",
      colors: ["white"],
      pattern: "solid",
      fit: "regular",
      formality: 2,
      season: "all",
      material: "light",
      ...over,
    } as GarmentAttrs,
    status: "available",
    photoRef: "",
    addedAt: 0,
    lastWornAt: null,
    corrections: [],
  };
}

describe("T-084 F-O1 — heat×formality penalties (consensus redesign)", () => {
  // #34-36: heavy/dark f3 pieces at 30° beach.
  const darkHeavyF3 = item("t", { slot: "top", colors: ["black"], formality: 3, material: "heavy" });
  const lightF1 = item("t2", { slot: "top", colors: ["white"], formality: 1, material: "light" });
  const shorts = item("b", { slot: "bottom", colors: ["navy"], formality: 1, material: "light" });
  const sandals = item("s", { slot: "shoes", colors: ["tan"], formality: 1, material: "light" });

  it("penalizes dark heavy f3 at 30° — multiple violations stack", () => {
    const res = heatFormalityPenalty([darkHeavyF3, shorts, sandals], 30, "beach");
    expect(res.penalty).toBeGreaterThanOrEqual(1.2); // heavy + dark-f3
    expect(res.notes.length).toBeGreaterThan(0);
  });

  it("penalizes f4+ outdoor and heavy shoes; indoor occasions only weight, gym at 24°", () => {
    const blazer = item("bl", { slot: "top", colors: ["cream"], formality: 4, material: "medium" });
    expect(heatFormalityPenalty([blazer, shorts, sandals], 27, "casual").penalty).toBeGreaterThanOrEqual(0.6);
    expect(heatFormalityPenalty([blazer, shorts, sandals], 27, "party").penalty).toBe(0);
    const heavyShoes = item("hs", { slot: "shoes", colors: ["black"], formality: 3, material: "heavy" });
    expect(heatFormalityPenalty([lightF1, shorts, heavyShoes], 28, "beach").penalty).toBeGreaterThanOrEqual(0.4);
    const smartF3 = item("t3", { slot: "top", colors: ["grey"], formality: 3, material: "medium" });
    expect(heatFormalityPenalty([smartF3, shorts, sandals], 24, "gym").penalty).toBeGreaterThanOrEqual(0.6);
    expect(heatFormalityPenalty([smartF3, shorts, sandals], 20, "gym").penalty).toBe(0);
  });

  it("end-to-end: a hot-day beach run ranks the light look above the dark heavy one", () => {
    const wardrobe = [darkHeavyF3, lightF1, shorts, sandals];
    const res = recommend({
      userId: "u-o1",
      wardrobe,
      context: makeContext({ occasion: "beach", tempC: 30 }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    // The light option must own top-1; the dark heavy look sinks.
    expect(res.outfits[0]!.garmentIds).toContain("t2");
    expect(res.outfits[0]!.garmentIds).not.toContain("t");
  });
});

describe("T-084 F-O2 — party formality floor + shoe slot (#10/#11/#32)", () => {
  const f4Dress = item("d", { slot: "dress", colors: ["black"], formality: 4, material: "medium" });
  const f3Heels = item("h", { slot: "shoes", colors: ["black"], formality: 3, material: "medium" });
  const whiteF2Shoes = item("s", { slot: "shoes", colors: ["white"], formality: 2, material: "medium" });
  const tee = item("t", { slot: "top", colors: ["white"], formality: 1, material: "light" });
  const shorts = item("b", { slot: "bottom", colors: ["grey"], formality: 1, material: "light" });

  it("an f4 dress with proper f3+ shoes is a party look", () => {
    expect(occasionCompatible([f4Dress, f3Heels], "party")).toBe(true);
  });

  it("Sable's shoe floor: f2 shoes are the #32 offender — rejected at party", () => {
    expect(occasionCompatible([f4Dress, whiteF2Shoes], "party")).toBe(false);
  });

  it("a tee-and-shorts body never passes as party", () => {
    expect(occasionCompatible([tee, shorts, f3Heels], "party")).toBe(false);
  });

  it("end-to-end: party options come from the dress with heels", () => {
    const wardrobe = [f4Dress, f3Heels, tee, shorts];
    const res = recommend({
      userId: "u-o2",
      wardrobe,
      context: makeContext({ occasion: "party", tempC: 20 }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    for (const o of res.outfits) {
      expect(o.garmentIds).toContain("d");
    }
  });
});

describe("T-084 F-O5 — autumn palette at summer heat (#19/#21)", () => {
  const autumnalTop = item("t", { slot: "top", colors: ["rust"], formality: 2, material: "light" });
  const autumnalBottom = item("b", { slot: "bottom", colors: ["brown"], formality: 2, material: "light" });
  const plainTop = item("t2", { slot: "top", colors: ["white"], formality: 2, material: "light" });
  const sandals = item("s", { slot: "shoes", colors: ["white"], formality: 1, material: "light" });
  const hot = makeContext({ occasion: "casual", tempC: 30 });
  const mild = makeContext({ occasion: "casual", tempC: 18 });

  it("two autumnal pieces damp the score at 30° and say so", () => {
    const res = weatherRule([autumnalTop, autumnalBottom, sandals], { context: hot } as never);
    expect(res.text.toLowerCase()).toContain("autumn");
    const plain = weatherRule([plainTop, autumnalBottom, sandals], { context: hot } as never);
    expect(res.score).toBeLessThan(plain.score);
  });

  it("no damp below the heat band — autumn at 18° is just an outfit", () => {
    const res = weatherRule([autumnalTop, autumnalBottom, sandals], { context: mild } as never);
    expect(res.text.toLowerCase()).not.toContain("autumn");
  });
});

describe("T-090 per-slot gym/beach ceilings", () => {
  const lightTop = item("t", { slot: "top", colors: ["white"], formality: 2, material: "light" });
  const f3Bottom = item("b", { slot: "bottom", colors: ["grey"], formality: 3, material: "medium" });
  const f2Bottom = item("b2", { slot: "bottom", colors: ["grey"], formality: 2, material: "light" });
  const lightShoes = item("s", { slot: "shoes", colors: ["white"], formality: 2, material: "light" });

  it("gym f3 bottom carries a primary ceiling penalty over f2", () => {
    const f3 = heatFormalityPenalty([lightTop, f3Bottom, lightShoes], 24, "gym").penalty;
    const f2 = heatFormalityPenalty([lightTop, f2Bottom, lightShoes], 24, "gym").penalty;
    expect(f3).toBeGreaterThan(f2 + 1.0);
  });

  it("beach f3 bottom and f3 shoes carry primary ceiling penalties", () => {
    const bottom = heatFormalityPenalty([lightTop, f3Bottom, lightShoes], 30, "beach").penalty;
    const shoes = heatFormalityPenalty(
      [lightTop, f2Bottom, item("hs", { slot: "shoes", colors: ["tan"], formality: 3, material: "medium" })],
      30,
      "beach",
    ).penalty;
    expect(bottom).toBeGreaterThanOrEqual(1.5);
    expect(shoes).toBeGreaterThanOrEqual(1.5);
  });
});
