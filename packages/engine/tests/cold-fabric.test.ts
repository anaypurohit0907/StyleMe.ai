import { describe, expect, it } from "vitest";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import {
  coldFabricMismatch,
  heatFabricMismatch,
  weatherRule,
} from "../src/rules";
import { makeContext } from "./helpers";

/**
 * T-229 F-P2: coldFabricMismatch — the inverse of T-226's heatFabricMismatch.
 * Warm-season fabrics (linen/chiffon/canvas) and sandals below 12° read as
 * a cold-weather gap. Legacy items without fabric data no-op exactly.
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

const LINEN = { fabric: { class: "linen" as const, confidence: 0.9 } };
const CHIFFON = { fabric: { class: "chiffon" as const, confidence: 0.9 } };
const CANVAS = { fabric: { class: "canvas" as const, confidence: 0.9 } };
const WOOL = { fabric: { class: "wool" as const, confidence: 0.9 } };
const SANDALS = { slot: "shoes" as const, subtype: "sandals", fabric: { class: "leather" as const, confidence: 0.9 } };

describe("coldFabricMismatch", () => {
  it("linen top below 12° counts", () => {
    const n = coldFabricMismatch([item("t", { ...LINEN })], 8);
    expect(n).toBe(1);
  });

  it("chiffon + linen + sandals below 12° stacks (3 items)", () => {
    const n = coldFabricMismatch(
      [item("t", { ...CHIFFON }), item("b", { slot: "bottom", ...LINEN }), item("s", { ...SANDALS })],
      5,
    );
    expect(n).toBe(3);
  });

  it("wool below 12° is fine (not a cold-light fabric)", () => {
    expect(coldFabricMismatch([item("t", { ...WOOL })], 5)).toBe(0);
  });

  it("linen at 14° is fine (above threshold)", () => {
    expect(coldFabricMismatch([item("t", { ...LINEN })], 14)).toBe(0);
  });

  it("sandals without fabric data still count (regardless of zero-shot material)", () => {
    const sandalsLight = item("s", { slot: "shoes", subtype: "sandals", material: "light" });
    const sandalsMedium = item("s", { slot: "shoes", subtype: "sandals", material: "medium" });
    expect(coldFabricMismatch([sandalsLight], 8)).toBe(1);
    expect(coldFabricMismatch([sandalsMedium], 8)).toBe(1);
  });

  it("boots below 12° are fine", () => {
    const boots = item("s", { slot: "shoes", subtype: "boot", fabric: { class: "leather", confidence: 0.9 } });
    expect(coldFabricMismatch([boots], 5)).toBe(0);
  });

  it("canvas hat (accessory) excluded — cold hat is not the gap", () => {
    const hat = item("a", { slot: "accessory", subtype: "hat", ...CANVAS });
    expect(coldFabricMismatch([hat], 5)).toBe(0);
  });

  it("legacy items without fabric/subtype no-op exactly", () => {
    expect(coldFabricMismatch([item("t", {})], 5)).toBe(0);
    expect(coldFabricMismatch([item("t", {})], 20)).toBe(0);
  });
});

describe("coldFabricMismatch weatherRule integration", () => {
  const body = [
    item("t", { slot: "top", colors: ["white"], ...LINEN }),
    item("b", { slot: "bottom", colors: ["grey"], ...LINEN }),
    item("s", { ...SANDALS }),
  ];

  it("linen + sandals at 8° casual carries the penalty + note", () => {
    const ctx = makeContext({ occasion: "casual", tempC: 8, isRaining: false });
    const res = weatherRule(body, { context: ctx } as never);
    expect(res.text.toLowerCase()).toContain("summer fabrics for the cold");
    // The cold-fabric penalty is non-zero (weatherRule has other terms; we
    // just need the note and that it subtracted).
    expect(res.score).toBeLessThan(0);
  });

  it("wool + boots at 8° casual: no cold-fabric note", () => {
    const warm = [
      item("t", { slot: "top", colors: ["white"], ...WOOL }),
      item("b", { slot: "bottom", colors: ["grey"], fabric: { class: "wool", confidence: 0.9 } }),
      item("s", { slot: "shoes", subtype: "boot", fabric: { class: "leather", confidence: 0.9 } }),
    ];
    const ctx = makeContext({ occasion: "casual", tempC: 8, isRaining: false });
    const res = weatherRule(warm, { context: ctx } as never);
    expect(res.text.toLowerCase()).not.toContain("summer fabrics");
  });

  it("heat + cold never fire on the same temperature (disambiguation)", () => {
    // At 30° only heat fires; at 8° only cold fires; neither fires at 18°.
    expect(coldFabricMismatch(body, 30)).toBe(0);
    expect(heatFabricMismatch(body, 8)).toBe(0);
    expect(heatFabricMismatch(body, 18)).toBe(0);
    expect(coldFabricMismatch(body, 18)).toBe(0);
    expect(coldFabricMismatch(body, 8) > 0).toBe(true);
  });
});
