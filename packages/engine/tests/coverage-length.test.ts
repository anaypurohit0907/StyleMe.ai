import { describe, expect, it } from "vitest";
import type { Garment, GarmentAttrs, Occasion } from "@styleme/schema";
import { coverageLength } from "../src";
import { weatherRule } from "../src/rules";
import { makeContext } from "./helpers";

/**
 * T-148 D8 — coverage/length from the silhouette profile:
 *  - band per slot from bbox aspect; frame coverage optional (legacy null)
 *  - weatherRule consumer: long/covered at heat + beach/gym, cropped at cold
 *  - absent silhouette = legacy no-op (no score change, no note)
 */
function sil(aspect: number, coverage?: number) {
  return {
    fill: 0.5,
    aspect,
    waistAt: null,
    widths: [1, 1, 1] as [number, number, number],
    ...(coverage !== undefined ? { coverage } : {}),
  };
}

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

function run(items: Garment[], occasion: Occasion, tempC: number) {
  const ctx = makeContext({ occasion, tempC, isRaining: false });
  return weatherRule(items, { context: ctx } as never);
}

describe("T-148 D8 coverage/length", () => {
  it("derives cropped/regular/long bands per slot from silhouette aspect", () => {
    expect(coverageLength(item("d", { slot: "dress", silhouette: sil(2.6, 0.4) }).attrs)).toEqual({
      band: "long",
      frameCoverage: 0.4,
    });
    expect(coverageLength(item("t", { slot: "top", silhouette: sil(1.0) }).attrs)?.band).toBe("cropped");
    expect(coverageLength(item("b", { slot: "bottom", silhouette: sil(1.7) }).attrs)?.band).toBe("regular");
    expect(coverageLength(item("o", { slot: "outerwear", silhouette: sil(2.2) }).attrs)?.band).toBe("long");
  });

  it("returns null for shoes/accessories, absent silhouette, and legacy silhouettes keep coverage null", () => {
    expect(coverageLength(item("s", { slot: "shoes", silhouette: sil(2.0) }).attrs)).toBeNull();
    expect(coverageLength(item("a", { slot: "accessory", silhouette: sil(2.0) }).attrs)).toBeNull();
    expect(coverageLength(item("legacy", {}).attrs)).toBeNull();
    expect(coverageLength(item("t115", { silhouette: sil(2.5) }).attrs)).toEqual({
      band: "long",
      frameCoverage: null,
    });
  });

  it("hot day: long/covered body piece takes a small penalty with an honest note; legacy no-op", () => {
    const legacy = run([item("t", { slot: "top" })], "casual", 30);
    const longDress = run([item("d", { slot: "dress", silhouette: sil(2.6, 0.4) })], "casual", 30);
    const plainDress = run([item("d", { slot: "dress" })], "casual", 30);
    expect(longDress.score).toBeLessThan(plainDress.score);
    expect(longDress.text.toLowerCase()).toContain("long or covered pieces in the heat");
    expect(legacy.text.toLowerCase()).not.toContain("long or covered");
  });

  it("beach/gym under 26°: long/covered piece takes a small penalty", () => {
    const beachLegacy = run([item("d", { slot: "dress" })], "beach", 22);
    const beachLong = run([item("d", { slot: "dress", silhouette: sil(2.6, 0.4) })], "beach", 22);
    expect(beachLong.score).toBeLessThan(beachLegacy.score);
    expect(beachLong.text.toLowerCase()).toContain("long or covered pieces for the beach");
    const gymLong = run([item("t", { slot: "top", silhouette: sil(1.8) })], "gym", 18);
    expect(gymLong.text.toLowerCase()).toContain("long or covered pieces for the gym");
  });

  it("cold day: cropped body piece takes a small penalty; absent silhouette unchanged", () => {
    const legacy = run([item("t", { slot: "top" })], "casual", 8);
    const cropped = run([item("t", { slot: "top", silhouette: sil(1.0) })], "casual", 8);
    expect(cropped.score).toBeLessThan(legacy.score);
    expect(cropped.text.toLowerCase()).toContain("cropped pieces in the cold");
    expect(legacy.text.toLowerCase()).not.toContain("cropped pieces");
  });
});
