import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";
import {
  rainCanvasSneakerMismatch,
  rainFabricMismatch,
  weatherRule,
} from "../src/rules";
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
    addedAt: Date.UTC(2026, 10, 1),
  };
}

const FAB = (cls: "velvet" | "silk" | "wool" | "knit" | "cotton" | "leather" | "canvas" | "denim", confidence = 0.9) =>
  ({ fabric: { class: cls, confidence } }) as Partial<GarmentAttrs>;

/**
 * T-305 — batch-06 F-Q1 remainder.
 * Canvas sneakers in rain (rows 13/14/35/46/51) and velvet/silk in rain
 * (rows 66/67/68) gate to least-bad with honest notes; non-rain untouched.
 */

describe("rainFabricMismatch", () => {
  const velvetTop = g("vt", "top", ["red"], 3, { subtype: "sweater", fit: "skin-tight", ...FAB("velvet") });
  const silkSkirt = g("ss", "bottom", ["navy"], 4, { subtype: "skirt", fit: "slim", ...FAB("silk") });
  const woolTrousers = g("wt", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...FAB("wool") });

  it("counts confident velvet + silk body pieces in rain", () => {
    expect(rainFabricMismatch([velvetTop, silkSkirt], true)).toBe(2);
    expect(rainFabricMismatch([velvetTop, woolTrousers], true)).toBe(1);
  });

  it("no rain → 0 (non-rain untouched)", () => {
    expect(rainFabricMismatch([velvetTop, silkSkirt], false)).toBe(0);
  });

  it("wool/denim/cotton body and sub-floor fabric reads are not counted", () => {
    const cottonTee = g("ct", "top", ["white"], 2, { subtype: "t-shirt", ...FAB("cotton") });
    const lowConf = g("lc", "top", ["red"], 3, { subtype: "sweater", ...FAB("velvet", 0.4) });
    expect(rainFabricMismatch([cottonTee, woolTrousers], true)).toBe(0);
    expect(rainFabricMismatch([lowConf, woolTrousers], true)).toBe(0);
  });

  it("velvet/silk accessories are not counted (body/dress only)", () => {
    const silkScarf = g("sc", "accessory", ["red"], 3, { subtype: "scarf", ...FAB("silk") });
    expect(rainFabricMismatch([woolTrousers, silkScarf], true)).toBe(0);
  });
});

describe("rainCanvasSneakerMismatch", () => {
  const canvasSneakers = g("cs", "shoes", ["white"], 2, { subtype: "sneakers", ...FAB("canvas") });
  const leatherBoots = g("lb", "shoes", ["black"], 4, { subtype: "boot", ...FAB("leather") });
  const legacySneakers = g("ls", "shoes", ["white"], 2, { subtype: "sneakers" });

  it("canvas sneakers in rain → true; leather boots / fabric-less sneakers → false", () => {
    expect(rainCanvasSneakerMismatch([canvasSneakers], true)).toBe(true);
    expect(rainCanvasSneakerMismatch([leatherBoots], true)).toBe(false);
    expect(rainCanvasSneakerMismatch([legacySneakers], true)).toBe(false);
  });

  it("no rain → false", () => {
    expect(rainCanvasSneakerMismatch([canvasSneakers], false)).toBe(false);
  });

  it("running shoes in canvas also count; leather sneakers do not", () => {
    const canvasRunners = g("cr", "shoes", ["white"], 2, { subtype: "running shoes", ...FAB("canvas") });
    const leatherSneakers = g("ls2", "shoes", ["white"], 2, { subtype: "sneakers", ...FAB("leather") });
    expect(rainCanvasSneakerMismatch([canvasRunners], true)).toBe(true);
    expect(rainCanvasSneakerMismatch([leatherSneakers], true)).toBe(false);
  });
});

describe("T-305 row 66 shape — double velvet at rainy-day 10°", () => {
  const velvetTop = g("vt", "top", ["red"], 3, { subtype: "sweater", fit: "skin-tight", ...FAB("velvet") });
  const velvetTrousers = g("vb", "bottom", ["black"], 4, { subtype: "trousers", fit: "tailored", ...FAB("velvet") });
  const boots = g("bt", "shoes", ["black"], 4, { subtype: "boot", ...FAB("leather") });
  const leatherJacket = g("lj", "outerwear", ["red"], 3, { subtype: "jacket", fit: "slim", ...FAB("leather") });
  const bag = g("bg", "accessory", ["black"], 3, { subtype: "bag", ...FAB("leather") });
  const row66 = [velvetTop, velvetTrousers, boots, leatherJacket, bag];

  it("weatherRule carries the velvet/silk note in rain and stays silent dry", () => {
    const wet = weatherRule(row66, {
      context: makeContext({ occasion: "rainy-day", tempC: 10, isRaining: true }),
    } as never);
    expect(wet.text.toLowerCase()).toContain("velvet and silk don't belong in the rain");
    const dry = weatherRule(row66, {
      context: makeContext({ occasion: "rainy-day", tempC: 10, isRaining: false }),
    } as never);
    expect(dry.text.toLowerCase()).not.toContain("velvet and silk");
  });

  it("tasteCompatible gates row 66 in rain; dry velvet stays clean", () => {
    expect(tasteCompatible(row66, "rainy-day", 10, true)).toBe(false);
    expect(tasteCompatible(row66, "rainy-day", 10, false)).toBe(true);
    // 3-arg legacy callers default isRaining=false → unchanged behavior.
    expect(tasteCompatible(row66, "rainy-day", 10)).toBe(true);
  });

  it("sparse rainy-day wardrobe falls back to least-bad with the honest note", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: row66,
      context: makeContext({ occasion: "rainy-day", tempC: 10, isRaining: true }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text.toLowerCase()).toContain("velvet and silk don't belong in the rain");
  });
});

describe("T-305 rows 13/14 shape — canvas sneakers vs leather boots in rain", () => {
  const sweater = g("sw", "top", ["black"], 3, { subtype: "sweater", fit: "relaxed", ...FAB("knit") });
  const skirt = g("sk", "bottom", ["black"], 3, { subtype: "skirt", fit: "slim", ...FAB("wool") });
  const coat = g("ct", "outerwear", ["cream"], 3, { subtype: "coat", fit: "relaxed", ...FAB("wool") });
  const bag = g("bg", "accessory", ["black"], 3, { subtype: "bag", ...FAB("leather") });
  const canvasSneakers = g("cs", "shoes", ["white"], 2, { subtype: "sneakers", ...FAB("canvas") });
  const leatherBoots = g("lb", "shoes", ["black"], 4, { subtype: "boot", ...FAB("leather") });

  it("weatherRule adds the canvas note only when canvas sneakers are in rain", () => {
    const wet = weatherRule([sweater, skirt, coat, bag, canvasSneakers], {
      context: makeContext({ occasion: "travel", tempC: 14, isRaining: true }),
    } as never);
    expect(wet.text.toLowerCase()).toContain("canvas sneakers soak in the rain");
    const boots = weatherRule([sweater, skirt, coat, bag, leatherBoots], {
      context: makeContext({ occasion: "travel", tempC: 14, isRaining: true }),
    } as never);
    expect(boots.text.toLowerCase()).not.toContain("canvas sneakers");
  });

  it("tasteCompatible gates canvas sneakers in rain but keeps leather boots clean", () => {
    expect(tasteCompatible([sweater, skirt, coat, bag, canvasSneakers], "travel", 14, true)).toBe(false);
    expect(tasteCompatible([sweater, skirt, coat, bag, canvasSneakers], "travel", 14, false)).toBe(true);
    expect(tasteCompatible([sweater, skirt, coat, bag, leatherBoots], "travel", 14, true)).toBe(true);
  });

  it("sparse canvas-only wardrobe falls back to least-bad with the canvas note", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: [sweater, skirt, coat, bag, canvasSneakers],
      context: makeContext({ occasion: "travel", tempC: 14, isRaining: true }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text.toLowerCase()).toContain("canvas sneakers soak in the rain");
  });
});
