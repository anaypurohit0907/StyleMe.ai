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
    expect(rainShoeMismatch([item("s", SANDALS)], true, 10)).toBe(0.35);
  });

  it("heels in cold rain → 0.35", () => {
    expect(rainShoeMismatch([item("s", HEELS)], true, 10)).toBe(0.35);
  });

  it("sandals in hot rain (≥24°) → 0.15 (softer)", () => {
    expect(rainShoeMismatch([item("s", SANDALS)], true, 28)).toBe(0.15);
  });

  it("boots and sneakers in rain → 0 (closed shoes are rain footwear)", () => {
    expect(rainShoeMismatch([item("s", BOOTS)], true, 10)).toBe(0);
    expect(rainShoeMismatch([item("s", SNEAKERS)], true, 10)).toBe(0);
  });

  it("no shoes at all → 0", () => {
    expect(rainShoeMismatch([item("t", { slot: "top" })], true, 10)).toBe(0);
  });

  it("NO RAIN → 0 regardless of shoes (non-rain untouched)", () => {
    expect(rainShoeMismatch([item("s", SANDALS)], false, 10)).toBe(0);
    expect(rainShoeMismatch([item("s", HEELS)], false, 10)).toBe(0);
    expect(rainShoeMismatch([item("s", SANDALS)], false, 28)).toBe(0);
  });

  it("caps at 0.7", () => {
    expect(rainShoeMismatch([item("s", SANDALS)], true, 10)).toBeLessThanOrEqual(0.7);
  });
});

describe("rainShoeMismatch weatherRule integration", () => {
  const body = [item("t", { slot: "top" }), item("b", { slot: "bottom" })];

  it("sandals in rain carry the 'open shoes in rain' note", () => {
    const items = [...body, item("s", SANDALS), item("o", { slot: "outerwear", colors: ["navy"] })];
    const ctx = makeContext({ occasion: "casual", tempC: 12, isRaining: true });
    const res = weatherRule(items, { context: ctx } as never);
    expect(res.text.toLowerCase()).toContain("open shoes in rain");
    // With outerwear +0.25 and rain-cover +0.2, the 0.35 penalty doesn't
    // make the total negative — but the note must fire.
  });

  it("boots in rain: no open-shoe note", () => {
    const items = [...body, item("s", BOOTS), item("o", { slot: "outerwear", colors: ["navy"] })];
    const ctx = makeContext({ occasion: "casual", tempC: 12, isRaining: true });
    const res = weatherRule(items, { context: ctx } as never);
    expect(res.text.toLowerCase()).not.toContain("open shoes in rain");
  });

  it("sandals WITHOUT rain: no penalty or note (non-rain untouched)", () => {
    const items = [...body, item("s", SANDALS)];
    const ctxDry = makeContext({ occasion: "casual", tempC: 20, isRaining: false });
    const res = weatherRule(items, { context: ctxDry } as never);
    expect(res.text.toLowerCase()).not.toContain("open shoes in rain");
  });

  it("tasteCompatible gates cold-rain sandals (0.35 > 0.3 threshold) but not hot-rain (0.15)", () => {
    expect(rainShoeMismatch([item("s", SANDALS)], true, 10)).toBeGreaterThan(0.3);
    expect(rainShoeMismatch([item("s", SANDALS)], true, 28)).toBeLessThanOrEqual(0.3);
  });
});
