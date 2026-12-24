import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";
import {
  COLD_SHORTS_MAX_TEMP,
  RAIN_SHORTS_MAX_TEMP,
  rainShortsMismatch,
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

const DENIM = { fabric: { class: "denim" as const, confidence: 0.9 } };
const SHORTS = { slot: "bottom" as const, subtype: "shorts", colors: ["blue"], ...DENIM };

/**
 * T-317 — batch-06 F-S2: rain × denim shorts 15–20°.
 * Row 25: brunch 18° rain with denim shorts + boots — coldShortsMismatch
 * stops at 15°, so 15–20° rain still offered shorts clean. Additive
 * rainShortsMismatch covers the band; dry 15–20° stays clean.
 */
describe("rainShortsMismatch", () => {
  it("denim shorts at 18° rain count (row 25 band)", () => {
    expect(rainShortsMismatch([item("b", { ...SHORTS })], true, 18)).toBe(1);
  });

  it("15° and 19° rain count (band edges inclusive/exclusive)", () => {
    expect(rainShortsMismatch([item("b", { ...SHORTS })], true, COLD_SHORTS_MAX_TEMP)).toBe(1);
    expect(rainShortsMismatch([item("b", { ...SHORTS })], true, RAIN_SHORTS_MAX_TEMP - 1)).toBe(1);
  });

  it("20°+ rain and dry 18° stay clean", () => {
    expect(rainShortsMismatch([item("b", { ...SHORTS })], true, RAIN_SHORTS_MAX_TEMP)).toBe(0);
    expect(rainShortsMismatch([item("b", { ...SHORTS })], true, 28)).toBe(0);
    expect(rainShortsMismatch([item("b", { ...SHORTS })], false, 18)).toBe(0);
  });

  it("below 15° is coldShortsMismatch's axis (no double-count)", () => {
    expect(rainShortsMismatch([item("b", { ...SHORTS })], true, 10)).toBe(0);
  });

  it("pants/skirt/untyped bottoms never count; undefined temp no-ops", () => {
    for (const subtype of ["pants", "skirt", "leggings"]) {
      expect(rainShortsMismatch([item("b", { slot: "bottom", subtype })], true, 18)).toBe(0);
    }
    expect(rainShortsMismatch([item("b", { slot: "bottom", ...DENIM })], true, 18)).toBe(0);
    expect(rainShortsMismatch([item("b", { ...SHORTS })], true)).toBe(0);
  });
});

describe("rainShortsMismatch weatherRule + tasteCompatible", () => {
  const top = item("t", { slot: "top", colors: ["blue"], formality: 3, subtype: "blouse", pattern: "striped", fabric: { class: "cotton", confidence: 0.9 } });
  const boots = item("s", { slot: "shoes", colors: ["brown"], formality: 3, subtype: "boot", fabric: { class: "leather", confidence: 0.9 } });
  const jacket = item("o", { slot: "outerwear", colors: ["black"], formality: 3, subtype: "jacket", fabric: { class: "leather", confidence: 0.9 } });
  const shorts = item("b", { ...SHORTS });
  const pants = item("b", { slot: "bottom", subtype: "pants", colors: ["blue"], formality: 2, ...DENIM });
  const row25 = [top, shorts, boots, jacket];

  it("18° rain: shorts get the penalty + note; pants rank above", () => {
    const wet = weatherRule([top, shorts, boots, jacket], {
      context: makeContext({ occasion: "brunch", tempC: 18, isRaining: true }),
    } as never);
    expect(wet.text.toLowerCase()).toContain("shorts leave your legs exposed");
    const wetPants = weatherRule([top, pants, boots, jacket], {
      context: makeContext({ occasion: "brunch", tempC: 18, isRaining: true }),
    } as never);
    expect(wetPants.score).toBeGreaterThan(wet.score);
  });

  it("18° dry: no rain-shorts note or penalty", () => {
    const dry = weatherRule([top, shorts, boots, jacket], {
      context: makeContext({ occasion: "brunch", tempC: 18, isRaining: false }),
    } as never);
    expect(dry.text.toLowerCase()).not.toContain("shorts leave your legs exposed");
  });

  it("row 25 shape fails preferred pool in rain, stays clean dry", () => {
    expect(tasteCompatible(row25, "brunch", 18, true)).toBe(false);
    expect(tasteCompatible(row25, "brunch", 18, false)).toBe(true);
    expect(tasteCompatible([top, pants, boots, jacket], "brunch", 18, true)).toBe(true);
  });

  it("10° rain still caught once by coldShorts (no duplicate rain-shorts note)", () => {
    const res = weatherRule([top, shorts, boots, jacket], {
      context: makeContext({ occasion: "brunch", tempC: 10, isRaining: true }),
    } as never);
    expect(res.text.toLowerCase()).toContain("shorts in the cold");
    expect(res.text.toLowerCase()).not.toContain("shorts leave your legs exposed");
  });

  it("sparse row-25 wardrobe falls back to least-bad with the honest note", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: row25,
      context: makeContext({ occasion: "brunch", tempC: 18, isRaining: true }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text.toLowerCase()).toContain("shorts leave your legs exposed");
  });
});
