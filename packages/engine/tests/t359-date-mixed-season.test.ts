import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";
import { occasionTastePenalty } from "../src/rules";
import { makeContext } from "./helpers";

/**
 * T-359 — Anay F-Y2 (mega-pack row 70): date 24° knit sweater + black shorts
 * + tan sandals + canvas bag was emitted clean. The T-340 season-mix gate
 * covered casual/rainy-day only; date joins the 20–25° band. Coffee/brunch
 * and day-out stay untouched (Anay only asked for date).
 */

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

const KNIT = { fabric: { class: "knit" as const, confidence: 0.9 } };
const COTTON = { fabric: { class: "cotton" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };
const CANVAS = { fabric: { class: "canvas" as const, confidence: 0.9 } };

const greyKnitSweater = g("t", "top", ["grey"], 2, { subtype: "sweater", fit: "relaxed", ...KNIT });
const blackShorts = g("b", "bottom", ["black"], 2, { subtype: "shorts", ...COTTON });
const tanSandals = g("s", "shoes", ["tan"], 2, { subtype: "sandals", ...LEATHER });
const canvasBag = g("a", "accessory", ["grey"], 2, { subtype: "bag", ...CANVAS });
const cottonTee = g("t2", "top", ["white"], 1, { subtype: "t-shirt", ...COTTON });
const linenShorts = g("b2", "bottom", ["cream"], 2, { subtype: "shorts", fabric: { class: "linen" as const, confidence: 0.9 } });
const sneakers = g("s2", "shoes", ["white"], 1, { subtype: "sneakers", ...CANVAS });

describe("T-359 F-Y2 date 24° mixed-season sweater + shorts", () => {
  it("row 70 shape fails preferred at date 24° with the sweater note", () => {
    const outfit = [greyKnitSweater, blackShorts, tanSandals, canvasBag];
    expect(tasteCompatible(outfit, "date", 24)).toBe(false);
    const pen = occasionTastePenalty(outfit, "date", 24, true);
    expect(pen.notes).toContain("a sweater with shorts mixes seasons");
    expect(pen.penalty).toBeGreaterThanOrEqual(2.4);
  });

  it("row 70 sparse wardrobe falls back to least-bad carrying the note", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: [greyKnitSweater, blackShorts, tanSandals, canvasBag],
      context: makeContext({ occasion: "date", tempC: 24 }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text).toContain("a sweater with shorts mixes seasons");
  });

  it("warm-date coherent outfit stays clean (dress + sandals + bag)", () => {
    const redDress = g("d3", "dress", ["red"], 3, { subtype: "dress" });
    expect(tasteCompatible([redDress, tanSandals, canvasBag], "date", 24)).toBe(true);
  });

  it("band edges and non-date occasions untouched", () => {
    expect(tasteCompatible([greyKnitSweater, blackShorts, tanSandals], "date", 19)).toBe(true);
    expect(tasteCompatible([greyKnitSweater, blackShorts, tanSandals], "date", 20)).toBe(false);
    expect(tasteCompatible([greyKnitSweater, blackShorts, tanSandals], "coffee", 24)).toBe(true);
    expect(tasteCompatible([greyKnitSweater, blackShorts, tanSandals], "brunch", 22)).toBe(true);
    expect(tasteCompatible([greyKnitSweater, blackShorts, tanSandals], "day-out", 22)).toBe(true);
  });
});
