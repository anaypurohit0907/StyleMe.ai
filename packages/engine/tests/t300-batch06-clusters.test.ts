import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { recommend } from "../src";
import {
  accessoryOccasionAllowed,
  occasionTastePenalty,
  tasteCompatible,
  weatherRule,
} from "../src/rules";

/**
 * T-300 — batch-06 judge families:
 *  1. stay-home × evening/fancy wardrobe (overdress gate + penalty, no bag at home)
 *  2. conservative office × skin-tight body (gate + penalty; date/party untouched)
 *  3. least-bad sweater + sandals season mix (weather penalty + honest note)
 *  4. travel/errands sparse pink+green loud pair (preferred gate; least-bad fallback)
 */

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

const VELVET = { fabric: { class: "velvet" as const, confidence: 0.9 } };
const SILK = { fabric: { class: "silk" as const, confidence: 0.9 } };
const KNIT = { fabric: { class: "knit" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };

const redVelvetTop = item("t", {
  slot: "top",
  colors: ["red"],
  formality: 3,
  fit: "skin-tight",
  subtype: "sweater",
  ...VELVET,
});
const navySilkSkirt = item("b", {
  slot: "bottom",
  colors: ["navy"],
  formality: 4,
  fit: "slim",
  subtype: "skirt",
  ...SILK,
});
const tanSandals = item("s", {
  slot: "shoes",
  colors: ["tan"],
  formality: 3,
  subtype: "sandals",
  ...LEATHER,
});
const blackBag = item("a", {
  slot: "accessory",
  colors: ["black"],
  formality: 3,
  subtype: "bag",
  ...LEATHER,
});

describe("T-300 stay-home × evening/fancy wardrobe", () => {
  it("rejects velvet/silk/sandals evening look at stay-home; keeps casual lounge clean", () => {
    expect(tasteCompatible([redVelvetTop, navySilkSkirt, tanSandals], "stay-home", 21)).toBe(false);
    const lounge = [
      item("t", { slot: "top", colors: ["grey"], formality: 2, subtype: "sweater", fit: "relaxed", ...KNIT }),
      item("b", { slot: "bottom", colors: ["black"], formality: 2, subtype: "jeans" }),
      item("s", { slot: "shoes", colors: ["white"], formality: 2, subtype: "sneakers" }),
    ];
    expect(tasteCompatible(lounge, "stay-home", 21)).toBe(true);
    expect(tasteCompatible(lounge, "office", 21)).toBe(false);
  });

  it("penalizes and names overdress in least-bad ranking", () => {
    const res = occasionTastePenalty([redVelvetTop, navySilkSkirt, tanSandals], "stay-home", 21);
    expect(res.penalty).toBeGreaterThanOrEqual(2.4);
    expect(res.notes.join(" ")).toContain("too dressed up for staying in");
  });

  it("skips accessories at home (no leather bag on the couch)", () => {
    expect(accessoryOccasionAllowed(blackBag, "stay-home")).toBe(false);
    expect(accessoryOccasionAllowed(blackBag, "sick-day")).toBe(false);
    expect(accessoryOccasionAllowed(blackBag, "office")).toBe(true);
  });
});

describe("T-300 conservative office × skin-tight", () => {
  it("routes skin-tight body pieces to least-bad at interview/work; date-night keeps them", () => {
    const blackTrousers = item("b", {
      slot: "bottom",
      colors: ["black"],
      formality: 4,
      fit: "tailored",
      subtype: "trousers",
      ...VELVET,
    });
    const heels = item("s", { slot: "shoes", colors: ["black"], formality: 4, subtype: "heels" });
    const blazer = item("o", {
      slot: "outerwear",
      colors: ["black"],
      formality: 4,
      fit: "tailored",
      subtype: "blazer",
      ...VELVET,
    });
    const outfit = [redVelvetTop, blackTrousers, heels, blazer, blackBag];
    expect(tasteCompatible(outfit, "interview", 4)).toBe(false);
    expect(tasteCompatible(outfit, "work", 24)).toBe(false);
    expect(tasteCompatible(outfit, "date-night", 20)).toBe(true);
    const pen = occasionTastePenalty(outfit, "work", 24);
    expect(pen.penalty).toBeGreaterThanOrEqual(1.4);
    expect(pen.notes.join(" ")).toContain("skin-tight pieces read too bold for the office");
  });

  it("T-302 extends the gate: non-skin-tight velvet dress is also demoted at interview/work", () => {
    const dress = item("d", {
      slot: "dress",
      colors: ["black"],
      formality: 4,
      fit: "tailored",
      subtype: "dress",
      ...VELVET,
    });
    const heels = item("s", { slot: "shoes", colors: ["black"], formality: 4, subtype: "heels" });
    const blazer = item("o", {
      slot: "outerwear",
      colors: ["black"],
      formality: 4,
      fit: "tailored",
      subtype: "blazer",
      ...VELVET,
    });
    expect(tasteCompatible([dress, heels, blazer, blackBag], "interview", 4)).toBe(false);
    expect(occasionTastePenalty([dress, heels, blazer, blackBag], "interview", 4).notes.join(" ")).toContain("velvet reads too dressy for the office");
    // date-night keeps velvet allowed
    expect(tasteCompatible([dress, heels, blackBag], "date-night", 20)).toBe(true);
  });
});

describe("T-300 least-bad sweater + sandals season mix", () => {
  it("penalizes and names the mix vs boots", () => {
    const sweater = item("t", { slot: "top", colors: ["cream"], formality: 3, subtype: "sweater", ...KNIT });
    const jeans = item("b", { slot: "bottom", colors: ["blue"], formality: 2, subtype: "jeans" });
    const boots = item("s", { slot: "shoes", colors: ["brown"], formality: 3, subtype: "boot" });
    const ctx = { context: { occasion: "festival", weather: { tempC: 10, isRaining: false } } };
    const mix = weatherRule([sweater, jeans, tanSandals], ctx as never);
    const withBoots = weatherRule([sweater, jeans, boots], ctx as never);
    expect(mix.text).toContain("a sweater with sandals mixes seasons");
    expect(mix.score).toBeLessThan(withBoots.score);
  });
});

describe("T-300 sparse travel pink+green loud pair", () => {
  const wardrobe = [
    item("t", { slot: "top", colors: ["pink"], formality: 2, subtype: "t-shirt" }),
    item("b", { slot: "bottom", colors: ["green"], formality: 2, subtype: "shorts" }),
    item("s", { slot: "shoes", colors: ["white"], formality: 2, subtype: "sneakers" }),
  ];

  it("rejects pink+green from preferred travel pool; party stays allowed", () => {
    expect(tasteCompatible(wardrobe, "travel", 15)).toBe(false);
    expect(tasteCompatible(wardrobe, "party", 20)).toBe(true);
  });

  it("sparse travel still returns a least-bad outfit with the clash named", () => {
    const res = recommend({
      userId: "t300-sparse",
      wardrobe,
      context: {
        occasion: "travel",
        mood: "none",
        weather: { tempC: 15, isRaining: false },
        now: Date.UTC(2026, 11, 24),
      },
      prefs: emptyPreference(),
      topK: 3,
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    expect(res.outfits[0]!.reasons.some((r) => /loud complementary clash/i.test(r.text))).toBe(true);
  });
});
