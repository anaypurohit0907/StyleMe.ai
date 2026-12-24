import { describe, expect, it } from "vitest";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { weatherRule } from "../src/rules";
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

/**
 * T-310 — weatherRule rain notes express the rain context once. The cover
 * note ("no cover for the rain" / "covered for the rain") is always emitted
 * when raining; secondary rain fragments drop the trailing rain phrase.
 * Copy-only: scores/penalties unchanged.
 */
function rainCount(text: string): number {
  return (text.toLowerCase().match(/\brain\b/g) ?? []).length;
}

describe("T-310 weatherRule rain-note dedup", () => {
  const silkTop = item("t", { slot: "top", colors: ["white"], formality: 3, subtype: "blouse", fabric: { class: "silk", confidence: 0.9 } });
  const shorts = item("b", { slot: "bottom", colors: ["blue"], formality: 2, subtype: "shorts", fabric: { class: "denim", confidence: 0.9 } });
  const canvasSneakers = item("s", { slot: "shoes", colors: ["white"], formality: 2, subtype: "sneakers", fabric: { class: "canvas", confidence: 0.9 } });
  const sandals = item("sa", { slot: "shoes", colors: ["black"], formality: 2, subtype: "sandals", fabric: { class: "leather", confidence: 0.9 } });
  const coat = item("o", { slot: "outerwear", colors: ["cream"], formality: 3, subtype: "coat", fabric: { class: "wool", confidence: 0.9 } });

  it("worst-case 4-fragment stack says 'rain' exactly once", () => {
    const ctx = makeContext({ occasion: "rainy-day", tempC: 10, isRaining: true });
    const res = weatherRule([silkTop, shorts, canvasSneakers], { context: ctx } as never);
    const text = res.text.toLowerCase();
    expect(text).toContain("no cover for the rain");
    expect(text).toContain("shorts in the cold");
    expect(text).toContain("velvet and silk don't belong");
    expect(text).toContain("canvas sneakers soak");
    expect(rainCount(res.text)).toBe(1);
    expect(text).not.toContain("in the rain");
  });

  it("2-fragment stack (sandals + no cover) says 'rain' exactly once", () => {
    const ctx = makeContext({ occasion: "rainy-day", tempC: 12, isRaining: true });
    const res = weatherRule([silkTop, shorts, sandals], { context: ctx } as never);
    expect(res.text.toLowerCase()).toContain("no cover for the rain");
    expect(res.text.toLowerCase()).toContain("open shoes");
    expect(rainCount(res.text)).toBe(1);
  });

  it("2-fragment stack (covered + velvet/silk) says 'rain' exactly once", () => {
    const ctx = makeContext({ occasion: "rainy-day", tempC: 10, isRaining: true });
    const res = weatherRule([silkTop, shorts, canvasSneakers, coat], { context: ctx } as never);
    expect(res.text.toLowerCase()).toContain("covered for the rain");
    expect(res.text.toLowerCase()).toContain("canvas sneakers soak");
    expect(rainCount(res.text)).toBe(1);
  });

  it("dry context: no rain mention, shorts still cold", () => {
    const ctx = makeContext({ occasion: "rainy-day", tempC: 10, isRaining: false });
    const res = weatherRule([silkTop, shorts, sandals], { context: ctx } as never);
    expect(res.text.toLowerCase()).toContain("shorts in the cold");
    expect(rainCount(res.text)).toBe(0);
  });

  it("single-fragment rain context still reads naturally", () => {
    const ctx = makeContext({ occasion: "casual", tempC: 14, isRaining: true });
    const res = weatherRule([item("t2", { slot: "top" }), item("b2", { slot: "bottom" }), sandals], { context: ctx } as never);
    expect(res.text).toBe("No cover for the rain, open shoes.");
  });
});
