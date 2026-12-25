import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend } from "../src";
import {
  coldFuneralLightMismatch,
  coldWhiteHeelsMismatch,
  occasionTastePenalty,
  tasteCompatible,
  weatherRule,
} from "../src/rules";

function item(id: string, over: Partial<GarmentAttrs>): Garment {
  return {
    id,
    attrs: {
      slot: "top",
      colors: ["black"],
      pattern: "solid",
      fit: "regular",
      formality: 2,
      season: "all",
      material: "medium",
      ...over,
    } as GarmentAttrs,
    status: "available",
    photoRef: "",
    addedAt: 0,
    lastWornAt: null,
    corrections: [],
  };
}

const fab = (cls: NonNullable<GarmentAttrs["fabric"]>["class"]) => ({
  fabric: { class: cls, confidence: 0.9 },
});

// Mega Pastel row 36 shape: funeral 12° blue linen relaxed dress + white heels + cream cotton jacket.
const row36 = [
  item("d", { slot: "dress", colors: ["blue"], formality: 3, subtype: "dress", fit: "relaxed", ...fab("linen") }),
  item("s", { slot: "shoes", colors: ["white"], formality: 4, subtype: "heels" }),
  item("o", { slot: "outerwear", colors: ["cream"], formality: 3, subtype: "jacket", fit: "relaxed", ...fab("cotton") }),
];

// Mega Pastel row 39/40 shape: coffee 8° tank/tee + jeans + white heels + cream cotton jacket.
const row39 = [
  item("t", { slot: "top", colors: ["white"], formality: 2, subtype: "tank top", ...fab("cotton") }),
  item("b", { slot: "bottom", colors: ["blue"], formality: 2, subtype: "jeans", fit: "relaxed", ...fab("denim") }),
  item("s", { slot: "shoes", colors: ["white"], formality: 4, subtype: "heels" }),
  item("o", { slot: "outerwear", colors: ["cream"], formality: 3, subtype: "jacket", fit: "relaxed", ...fab("cotton") }),
];
const row51 = [
  ...row39,
  item("a", { slot: "accessory", colors: ["tan"], formality: 2, subtype: "hat", ...fab("cotton") }),
];

// Cold-weather proper outfit: knit + jeans + boots + wool coat at 8°.
const coldClean = [
  item("t2", { slot: "top", colors: ["grey"], formality: 2, subtype: "sweater", ...fab("knit") }),
  item("b2", { slot: "bottom", colors: ["blue"], formality: 2, subtype: "jeans", ...fab("denim") }),
  item("s2", { slot: "shoes", colors: ["black"], formality: 4, subtype: "boots", ...fab("leather") }),
  item("o2", { slot: "outerwear", colors: ["tan"], formality: 3, subtype: "coat", fit: "tailored", ...fab("wool") }),
];

// Cold funeral dark outfit: black wool coat + skirt + boots at 12°.
const funeralDark = [
  item("ft", { slot: "top", colors: ["black"], formality: 3, subtype: "sweater", ...fab("knit") }),
  item("fb", { slot: "bottom", colors: ["black"], formality: 3, subtype: "skirt", fit: "slim", ...fab("wool") }),
  item("fs", { slot: "shoes", colors: ["black"], formality: 4, subtype: "boots", ...fab("leather") }),
  item("fo", { slot: "outerwear", colors: ["black"], formality: 4, subtype: "coat", fit: "tailored", ...fab("wool") }),
];

// Funeral 26° light outfit — temp > 15, must stay untouched.
const funeralHotLight = [
  item("ht", { slot: "dress", colors: ["white"], formality: 3, subtype: "dress", fit: "relaxed", ...fab("linen") }),
  item("hs", { slot: "shoes", colors: ["white"], formality: 4, subtype: "heels" }),
];

function weatherText(items: Garment[], tempC: number, isRaining = false): string {
  return weatherRule(items, {
    context: {
      occasion: "coffee",
      mood: "none",
      weather: { tempC, isRaining },
      now: Date.UTC(2026, 11, 25),
    },
    prefs: emptyPreference(),
    wardrobeHasNeutral: true,
  }).text;
}

describe("T-358 F-Y1 cold white heels + cold funeral light outfit", () => {
  it("coldWhiteHeelsMismatch: white/cream heels at <=10° only; black heels and warm temps untouched", () => {
    expect(coldWhiteHeelsMismatch(row39, 8)).toBe(true);
    expect(coldWhiteHeelsMismatch(row39, 10)).toBe(true);
    expect(coldWhiteHeelsMismatch(row39, 11)).toBe(false);
    const blackHeels = [item("s", { slot: "shoes", colors: ["black"], formality: 4, subtype: "heels" })];
    expect(coldWhiteHeelsMismatch(blackHeels, 4)).toBe(false);
  });

  it("rows 39/40/51/52 shapes (8° white heels) fail preferred; weather note names the mismatch", () => {
    expect(tasteCompatible(row39, "coffee", 8)).toBe(false);
    expect(tasteCompatible(row51, "airport", 8)).toBe(false);
    expect(weatherText(row39, 8)).toMatch(/white heels are for warmer weather/i);
    expect(weatherText(coldClean, 8)).not.toMatch(/white heels are for warmer weather/i);
    expect(tasteCompatible(coldClean, "coffee", 8)).toBe(true);
  });

  it("row 36 shape (cold funeral blue linen + white heels) fails preferred and names the cold-funeral note", () => {
    expect(coldFuneralLightMismatch(row36, "funeral", 12)).toBe(true);
    expect(tasteCompatible(row36, "funeral", 12)).toBe(false);
    const pen = occasionTastePenalty(row36, "funeral", 12, true);
    expect(pen.penalty).toBeGreaterThanOrEqual(2.0);
    expect(pen.notes).toContain("too light for a cold funeral");
  });

  it("dark cold funeral outfit stays clean; funeral 26° light outfit untouched", () => {
    expect(coldFuneralLightMismatch(funeralDark, "funeral", 12)).toBe(false);
    expect(tasteCompatible(funeralDark, "funeral", 12)).toBe(true);
    expect(coldFuneralLightMismatch(funeralHotLight, "funeral", 26)).toBe(false);
    expect(tasteCompatible(funeralHotLight, "funeral", 26)).toBe(true);
  });

  it("sparse row-36 wardrobe returns least-bad with the cold-funeral note", () => {
    const res = recommend({
      userId: "t358-row36",
      wardrobe: row36,
      context: {
        occasion: "funeral",
        mood: "none",
        weather: { tempC: 12, isRaining: false },
        now: Date.UTC(2026, 11, 25),
      },
      prefs: emptyPreference(),
      topK: 3,
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    expect(res.outfits[0]!.reasons.some((r) => /too light for a cold funeral/i.test(r.text))).toBe(true);
  });
});
