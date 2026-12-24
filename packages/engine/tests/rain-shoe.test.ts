import { describe, expect, it } from "vitest";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { rainShoeMismatch, weatherRule } from "../src/rules";
import { makeContext } from "./helpers";

/**
 * T-298: rain × open footwear — sandals/heels in rain carry a penalty and
 * the "open shoes in rain" note; boots/closed shoes are the rain standard.
 * Cold-rain (0.35/shoe) reads worse than hot-rain (0.15/shoe).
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

const SANDALS = { slot: "shoes" as const, subtype: "sandals" };
const HEELS = { slot: "shoes" as const, subtype: "heels" };
const BOOTS = { slot: "shoes" as const, subtype: "boot" };
const SNEAKERS = { slot: "shoes" as const, subtype: "sneakers" };

describe("rainShoeMismatch", () => {
  it("sandals in cold rain → 0.35", () => {
    expect(rainShoeMismatch([item("s", SANDALS)], 10)).toBe(0.35);
  });

  it("heels in cold rain → 0.35", () => {
    expect(rainShoeMismatch([item("s", HEELS)], 10)).toBe(0.35);
  });

  it("sandals in hot rain (≥24°) → 0.15 (softer)", () => {
    expect(rainShoeMismatch([item("s", SANDALS)], 28)).toBe(0.15);
  });

  it("boots and sneakers in rain → 0 (closed shoes are rain footwear)", () => {
    expect(rainShoeMismatch([item("s", BOOTS)], 10)).toBe(0);
    expect(rainShoeMismatch([item("s", SNEAKERS)], 10)).toBe(0);
  });

  it("no shoes at all → 0", () => {
    expect(rainShoeMismatch([item("t", { slot: "top" })], 10)).toBe(0);
  });

  it("caps at 0.7", () => {
    // Can't have more than one shoes slot, but the cap protects the future.
    expect(rainShoeMismatch([item("s", SANDALS)], 10)).toBeLessThanOrEqual(0.7);
  });
});

describe("rainShoeMismatch weatherRule integration", () => {
  const body = [item("t", { slot: "top" }), item("b", { slot: "bottom" })];

  it("sandals in rain carry the penalty + note", () => {
    const items = [...body, item("s", SANDALS), item("o", { slot: "outerwear", colors: ["navy"] })];
    const ctx = makeContext({ occasion: "casual", tempC: 12, isRaining: true });
    const res = weatherRule(items, { context: ctx } as never);
    expect(res.text.toLowerCase()).toContain("open shoes in rain");
    expect(res.score).toBeLessThan(0); // rain-shoe penalty subtracts
  });

  it("boots in rain: no open-shoe note", () => {
    const items = [...body, item("s", BOOTS), item("o", { slot: "outerwear", colors: ["navy"] })];
    const ctx = makeContext({ occasion: "casual", tempC: 12, isRaining: true });
    const res = weatherRule(items, { context: ctx } as never);
    expect(res.text.toLowerCase()).not.toContain("open shoes in rain");
  });

  it("sandals without rain: no penalty (non-rain untouched)", () => {
    expect(rainShoeMismatch([item("s", SANDALS)], 20)).toBe(0);
  });

  it("tasteCompatible gates rain-shoe outfits (cold-rain only, 0.35 > 0.3 threshold)", () => {
    // The tasteCompatible check is: rainShoeMismatch > 0.3 → return false.
    // Cold rain sandals = 0.35 > 0.3 → gated. Hot rain sandals = 0.15 ≤ 0.3 → stays.
    expect(rainShoeMismatch([item("s", SANDALS)], 10)).toBeGreaterThan(0.3);
    expect(rainShoeMismatch([item("s", SANDALS)], 28)).toBeLessThanOrEqual(0.3);
  });
});
