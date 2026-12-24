import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";
import {
  RAIN_OUTERWEAR_MAX_TEMP,
  RAIN_OUTERWEAR_MIN_TEMP,
  rainMissingOuterwear,
  weatherRule,
} from "../src/rules";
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

const LINEN = { fabric: { class: "linen" as const, confidence: 0.9 } };
const CHIFFON = { fabric: { class: "chiffon" as const, confidence: 0.9 } };
const BOOTS = { slot: "shoes" as const, subtype: "boot", colors: ["brown"], formality: 3, fabric: { class: "leather" as const, confidence: 0.9 } };
const HAT = { slot: "accessory" as const, subtype: "hat", colors: ["cream"], formality: 2 };
const BAG = { slot: "accessory" as const, subtype: "bag", colors: ["white"], formality: 2 };
const JACKET = { slot: "outerwear" as const, subtype: "jacket", colors: ["navy"], formality: 3, fabric: { class: "leather" as const, confidence: 0.9 } };

/**
 * T-322 — batch-08 F-T1: rain + light fabrics without outerwear at 15–16°.
 * Rows 48/56/57: linen/chiffon dress + boots + no jacket in cool rain were
 * clean; gate routes to least-bad, weatherRule adds a stronger penalty.
 */
describe("T-322 F-T1 rain missing outerwear", () => {
  // Row 48 shape: white linen dress + brown boots + canvas bag, coffee 15° rain
  const linenDress = item("ld", { slot: "dress", colors: ["white"], ...LINEN });
  const row48 = [linenDress, item("bt", BOOTS), item("bg", BAG)];
  // Row 56 shape: white linen dress + boots + cream hat, airport 16° rain
  const row56 = [linenDress, item("bt2", BOOTS), item("ht", HAT)];
  // Row 57 shape: teal chiffon dress + boots + cream hat, airport 16° rain
  const chiffonDress = item("cd", { slot: "dress", colors: ["teal"], formality: 3, ...CHIFFON });
  const row57 = [chiffonDress, item("bt3", BOOTS), item("ht2", HAT)];

  it("rainMissingOuterwear band: 10–17° rain light body no outerwear; 9°/18°+/dry/jacket false", () => {
    expect(rainMissingOuterwear(row48, true, 15)).toBe(true);
    expect(rainMissingOuterwear(row48, true, RAIN_OUTERWEAR_MIN_TEMP)).toBe(true);
    expect(rainMissingOuterwear(row48, true, RAIN_OUTERWEAR_MAX_TEMP - 1)).toBe(true);
    expect(rainMissingOuterwear(row48, true, RAIN_OUTERWEAR_MAX_TEMP)).toBe(false);
    expect(rainMissingOuterwear(row48, true, 9)).toBe(false);
    expect(rainMissingOuterwear(row48, true, 28)).toBe(false);
    expect(rainMissingOuterwear(row48, false, 15)).toBe(false);
    expect(rainMissingOuterwear([...row48, item("jk", JACKET)], true, 15)).toBe(false);
    // Narrow: cotton/denim body without outerwear in cool rain stays clean.
    const cottonDress = item("ct", { slot: "dress", colors: ["white"], fabric: { class: "cotton", confidence: 0.9 } });
    expect(rainMissingOuterwear([cottonDress, item("bt9", BOOTS), item("bg9", BAG)], true, 15)).toBe(false);
  });

  it("rows 48/56/57 shapes fail preferred pool in cool rain", () => {
    expect(tasteCompatible(row48, "coffee", 15, true)).toBe(false);
    expect(tasteCompatible(row56, "airport", 16, true)).toBe(false);
    expect(tasteCompatible(row57, "airport", 16, true)).toBe(false);
  });

  it("a jacket makes the same linen/chiffon outfits clean in cool rain", () => {
    expect(tasteCompatible([...row48, item("jk1", JACKET)], "coffee", 15, true)).toBe(true);
    expect(tasteCompatible([...row57, item("jk2", JACKET)], "airport", 16, true)).toBe(true);
  });

  it("dry cool weather and warm rain stay clean (band scoped)", () => {
    expect(tasteCompatible(row48, "coffee", 15, false)).toBe(true);
    // Warm-rain probes use non-leather flats so T-226 heat-fabric isn't the variable.
    const flats = item("fl", { slot: "shoes", colors: ["white"], subtype: "flats" });
    expect(tasteCompatible([linenDress, flats, item("bg3", BAG)], "coffee", 22, true)).toBe(true);
    expect(tasteCompatible([linenDress, flats, item("bg4", BAG)], "coffee", 28, true)).toBe(true);
  });

  it("weatherRule adds the stronger penalty for linen/chiffon body, note once", () => {
    const mediumDress = item("md", { slot: "dress", colors: ["white"], fabric: { class: "cotton", confidence: 0.9 } });
    const light = weatherRule(row48, {
      context: makeContext({ occasion: "coffee", tempC: 15, isRaining: true }),
    } as never);
    const heavy = weatherRule([mediumDress, item("bt4", BOOTS), item("bg2", BAG)], {
      context: makeContext({ occasion: "coffee", tempC: 15, isRaining: true }),
    } as never);
    expect(light.text.toLowerCase()).toContain("no cover for the rain");
    expect((light.text.toLowerCase().match(/\brain\b/g) ?? []).length).toBe(1);
    expect(light.score).toBeLessThan(heavy.score);
  });

  it("sparse row-48 wardrobe falls back to least-bad with the no-cover note", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: row48,
      context: makeContext({ occasion: "coffee", tempC: 15, isRaining: true }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text.toLowerCase()).toContain("no cover for the rain");
  });
});
