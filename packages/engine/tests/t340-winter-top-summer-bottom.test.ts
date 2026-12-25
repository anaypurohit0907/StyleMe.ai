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
const LINEN = { fabric: { class: "linen" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };

/**
 * T-340 — batch-10 F-V1: knit sweater + scarf + shorts at casual 23° (rows
 * 6/8). Winter top + summer bottom fails preferred in mild casual; cold
 * sweater + trousers stays clean; temp-banded 20–25°; casual-scoped.
 */
describe("T-340 F-V1 winter top + summer bottom", () => {
  const knitSweater = g("t", "top", ["grey"], 2, { subtype: "sweater", fit: "relaxed", ...KNIT });
  const cottonShorts = g("b", "bottom", ["grey"], 2, { subtype: "shorts", ...COTTON });
  const knitScarf = g("a", "accessory", ["grey"], 2, { subtype: "scarf", ...KNIT });
  const boots = g("s", "shoes", ["brown"], 3, { subtype: "boot", ...LEATHER });
  const runningShoes = g("s2", "shoes", ["white"], 1, { subtype: "running shoes", fabric: { class: "canvas" as const, confidence: 0.9 } });
  const woolTrousers = g("b2", "bottom", ["grey"], 3, { subtype: "trousers", ...WOOL });
  const cottonTee = g("t2", "top", ["teal"], 1, { subtype: "t-shirt", ...COTTON });
  const linenShorts = g("b3", "bottom", ["cream"], 2, { subtype: "shorts", ...LINEN });

  it("rows 6/8 shapes fail clean casual 23° with the sweater note", () => {
    for (const outfit of [
      [knitSweater, cottonShorts, boots, knitScarf],
      [knitSweater, cottonShorts, runningShoes, knitScarf],
    ]) {
      expect(tasteCompatible(outfit, "casual", 23)).toBe(false);
      const pen = occasionTastePenalty(outfit, "casual", 23, true);
      expect(pen.notes).toContain("a sweater with shorts mixes seasons");
      expect(pen.penalty).toBeGreaterThanOrEqual(2.4);
    }
  });

  it("cold outfit sweater + trousers stays clean", () => {
    expect(tasteCompatible([knitSweater, woolTrousers], "casual", 12)).toBe(true);
    expect(tasteCompatible([knitSweater, woolTrousers], "casual", 23)).toBe(true);
  });

  it("summer top + shorts clean; winter top + linen shorts also gated", () => {
    expect(tasteCompatible([cottonTee, cottonShorts], "casual", 23)).toBe(true);
    expect(tasteCompatible([knitSweater, linenShorts], "casual", 23)).toBe(false);
  });

  it("band: 20–25° casual; 19° and 26° unaffected; non-casual unaffected", () => {
    // Use a cotton sweater-subtype for 26°/date so T-226 heat-fabric isn't the variable.
    const sweaterSub = g("ts", "top", ["grey"], 2, { subtype: "sweater", ...COTTON });
    expect(tasteCompatible([knitSweater, cottonShorts], "casual", 19)).toBe(true);
    expect(tasteCompatible([knitSweater, cottonShorts], "casual", 20)).toBe(false);
    expect(tasteCompatible([knitSweater, cottonShorts], "casual", 25)).toBe(false);
    expect(tasteCompatible([sweaterSub, cottonShorts], "casual", 26)).toBe(true);
    expect(tasteCompatible([sweaterSub, cottonShorts], "date", 26)).toBe(true);
    // T-359 F-Y2 (mega row 70): date joins the band at 20–25° (knit sweater +
    // shorts at date 24° used to stay clean). Coffee/brunch stay untouched.
    expect(tasteCompatible([sweaterSub, cottonShorts], "date", 23)).toBe(false);
    expect(tasteCompatible([sweaterSub, cottonShorts], "coffee", 23)).toBe(true);
    expect(tasteCompatible([sweaterSub, cottonShorts], "brunch", 23)).toBe(true);
    // Scoped to literal casual (batch-09-regen WFH/day-out rows stay untouched).
    expect(tasteCompatible([knitSweater, cottonShorts], "work-from-home", 21)).toBe(true);
    expect(tasteCompatible([knitSweater, cottonShorts], "day-out", 22)).toBe(true);
  });

  it("sparse rows 6/8 wardrobe falls back to least-bad with the note", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: [knitSweater, cottonShorts, boots, knitScarf],
      context: makeContext({ occasion: "casual", tempC: 23 }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text).toContain("a sweater with shorts mixes seasons");
  });
});
