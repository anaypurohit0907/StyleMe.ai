/**
 * T-084 — oracle batch-01 verdicts as engine regression tests.
 *
 * Every fixture mirrors an outfit Anay thumbed down (or its borderline),
 * with the attrs the engine saw. F-O1 heat×formality (#34-36/#46-48),
 * F-O2 party floor (#10/#11/#32), F-O5 season weight (#19/#21).
 */
import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { recommend } from "../src";
import { occasionCompatible, temperatureCompatible, weatherRule } from "../src/rules";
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

describe("T-084 F-O1 — temperatureCompatible (heat×formality)", () => {
  // #34-36: heavy/dark f3 pieces at 30° beach.
  const darkHeavyF3 = item("t", { slot: "top", colors: ["black"], formality: 3, material: "heavy" });
  const lightF1 = item("t2", { slot: "top", colors: ["white"], formality: 1, material: "light" });
  const shorts = item("b", { slot: "bottom", colors: ["navy"], formality: 1, material: "light" });
  const sandals = item("s", { slot: "shoes", colors: ["tan"], formality: 1, material: "light" });

  it("rejects a dark heavy f3 body piece at 30° (any occasion)", () => {
    expect(temperatureCompatible([darkHeavyF3, shorts, sandals], 30, "beach")).toBe(false);
    expect(temperatureCompatible([darkHeavyF3, shorts, sandals], 30, "casual")).toBe(false);
  });

  it("rejects f4+ structured pieces and heavy shoes at heat", () => {
    const blazer = item("bl", { slot: "top", colors: ["cream"], formality: 4, material: "medium" });
    expect(temperatureCompatible([blazer, shorts, sandals], 27, "casual")).toBe(false);
    const heavyShoes = item("hs", { slot: "shoes", colors: ["black"], formality: 3, material: "heavy" });
    expect(temperatureCompatible([lightF1, shorts, heavyShoes], 28, "beach")).toBe(false);
  });

  it("allows light casual looks at 30°, and everything on a cold day", () => {
    expect(temperatureCompatible([lightF1, shorts, sandals], 30, "beach")).toBe(true);
    expect(temperatureCompatible([darkHeavyF3, shorts, sandals], 5, "casual")).toBe(true);
  });

  it("gym at 24°+ stays casual and light", () => {
    const smartF3 = item("t3", { slot: "top", colors: ["grey"], formality: 3, material: "medium" });
    expect(temperatureCompatible([smartF3, shorts, sandals], 24, "gym")).toBe(false);
    expect(temperatureCompatible([smartF3, shorts, sandals], 20, "gym")).toBe(true);
  });

  it("end-to-end: a hot-day beach run never emits the dark heavy f3 look", () => {
    const wardrobe = [darkHeavyF3, lightF1, shorts, sandals];
    const res = recommend({
      userId: "u-o1",
      wardrobe,
      context: makeContext({ occasion: "beach", tempC: 30 }),
      prefs: emptyPreference(),
    });
    for (const o of res.outfits) {
      expect(o.garmentIds).not.toContain("t");
    }
  });
});

describe("T-084 F-O2 — party formality floor (#10/#11/#32)", () => {
  const f4Dress = item("d", { slot: "dress", colors: ["black"], formality: 4, material: "medium" });
  const whiteF2Shoes = item("s", { slot: "shoes", colors: ["white"], formality: 2, material: "medium" });
  const tee = item("t", { slot: "top", colors: ["white"], formality: 1, material: "light" });
  const shorts = item("b", { slot: "bottom", colors: ["grey"], formality: 1, material: "light" });

  it("an f4 dress with casual white shoes is still a party look", () => {
    // The exact #32 shape: shoes must not drag the dress below the floor.
    expect(occasionCompatible([f4Dress, whiteF2Shoes], "party")).toBe(true);
  });

  it("a tee-and-shorts body never passes as party", () => {
    expect(occasionCompatible([tee, shorts, whiteF2Shoes], "party")).toBe(false);
  });

  it("end-to-end: party options come from the dress, not the casual set", () => {
    const wardrobe = [f4Dress, tee, shorts, whiteF2Shoes];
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
