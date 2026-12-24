import { describe, expect, it } from "vitest";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import {
  COLD_SHORTS_MAX_TEMP,
  coldShortsMismatch,
  tasteCompatible,
  weatherRule,
} from "../src/rules";
import { makeContext } from "./helpers";

/**
 * T-299 (batch-06 judge family): coldShortsMismatch — skin exposure at
 * cold, the axis coldFabricMismatch cannot see. Denim shorts read "medium"
 * on the material axis, but bare legs at 10° are still a cold-weather gap:
 * below 15° with or without rain (rain amplifies at the consumer), warm/hot
 * contexts untouched, untyped bottoms never guessed.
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

const DENIM = { fabric: { class: "denim" as const, confidence: 0.9 } };
const SHORTS = { slot: "bottom" as const, subtype: "shorts", colors: ["blue"], ...DENIM };

describe("coldShortsMismatch", () => {
  it("denim shorts at 14° count (material axis says medium — still a gap)", () => {
    expect(coldShortsMismatch([item("b", { ...SHORTS })], 14)).toBe(1);
  });

  it("shorts at 10° without fabric data count too", () => {
    expect(coldShortsMismatch([item("b", { slot: "bottom", subtype: "shorts" })], 10)).toBe(1);
  });

  it("15° is the boundary — not a gap", () => {
    expect(coldShortsMismatch([item("b", { ...SHORTS })], COLD_SHORTS_MAX_TEMP)).toBe(0);
  });

  it("20°/28° are fine (warm and hot contexts untouched)", () => {
    expect(coldShortsMismatch([item("b", { ...SHORTS })], 20)).toBe(0);
    expect(coldShortsMismatch([item("b", { ...SHORTS })], 28)).toBe(0);
  });

  it("pants/leggings/skirt at 10° are fine (subtype gate)", () => {
    for (const subtype of ["pants", "leggings", "skirt", "joggers"]) {
      expect(coldShortsMismatch([item("b", { slot: "bottom", subtype })], 10)).toBe(0);
    }
  });

  it("untyped bottoms are never guessed", () => {
    expect(coldShortsMismatch([item("b", { slot: "bottom", ...DENIM })], 8)).toBe(0);
  });

  it("a 'shorts' subtype on a top slot does not count (slot gate)", () => {
    expect(coldShortsMismatch([item("t", { slot: "top", subtype: "shorts" })], 8)).toBe(0);
  });

  it("shorts among other bottoms counts once per shorts piece", () => {
    const out = [
      item("b1", { ...SHORTS }),
      item("b2", { slot: "bottom", subtype: "pants", colors: ["grey"], ...DENIM }),
    ];
    expect(coldShortsMismatch(out, 8)).toBe(1);
  });

  it("undefined temp (offline context) no-ops", () => {
    expect(coldShortsMismatch([item("b", { ...SHORTS })])).toBe(0);
  });
});

describe("coldShortsMismatch weatherRule integration", () => {
  const top = item("t", { slot: "top", colors: ["white"], fabric: { class: "cotton", confidence: 0.9 } });
  const shoes = item("s", { slot: "shoes", subtype: "sneakers", colors: ["white"], fabric: { class: "canvas", confidence: 0.9 } });
  const shorts = item("b", { ...SHORTS });
  const pants = item("b", { slot: "bottom", subtype: "pants", colors: ["blue"], ...DENIM });

  const run = (bottom: Garment, tempC: number, isRaining: boolean) =>
    weatherRule([top, bottom, shoes], {
      context: makeContext({ occasion: "casual", tempC, isRaining }),
    } as never);

  it("shorts at 14° carry the penalty + note; the same outfit with pants ranks above", () => {
    const withShorts = run(shorts, 14, false);
    expect(withShorts.text.toLowerCase()).toContain("shorts in the cold");
    expect(run(pants, 14, false).score).toBeGreaterThan(withShorts.score);
  });

  it("rain amplifies: 10° rain sinks below 10° dry (rain note)", () => {
    const rain = run(shorts, 10, true);
    const dry = run(shorts, 10, false);
    expect(rain.text.toLowerCase()).toContain("shorts in the cold rain");
    expect(dry.text.toLowerCase()).toContain("shorts in the cold");
    expect(rain.score).toBeLessThan(dry.score);
  });

  it("no shorts note at 24° (warm context untouched)", () => {
    expect(run(shorts, 24, false).text.toLowerCase()).not.toContain("shorts in the cold");
  });
});

describe("coldShortsMismatch tasteCompatible gate", () => {
  // casual, formality-2 body, white/blue palette, sneakers — no other gate
  // fires; the shorts gate is the only variable.
  const top = item("t", { slot: "top", colors: ["white"], formality: 2 });
  const shoes = item("s", { slot: "shoes", subtype: "sneakers", colors: ["white"], formality: 2 });
  const shorts = item("b", { ...SHORTS, formality: 2 });
  const pants = item("b", { slot: "bottom", subtype: "pants", colors: ["blue"], formality: 2 });

  it("shorts at 12° are not a clean preferred pick (least-bad pool)", () => {
    expect(tasteCompatible([top, shorts, shoes], "casual", 12)).toBe(false);
  });

  it("the same outfit with pants at 12° stays clean (no regression)", () => {
    expect(tasteCompatible([top, pants, shoes], "casual", 12)).toBe(true);
  });

  it("shorts at 20° stay clean (warm context untouched)", () => {
    expect(tasteCompatible([top, shorts, shoes], "casual", 20)).toBe(true);
  });
});
