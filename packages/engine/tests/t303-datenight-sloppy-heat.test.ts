import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";
import { heatFabricMismatch, weatherRule } from "../src/rules";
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

/**
 * T-303 — batch-06 F-Q5/F-Q6.
 * F-Q5: date-family sloppy floor — oversized graphic tee + baggy jeans at
 * bodyAvg ≤2 (row 33) is not a clean date-night pick; plain tee + regular
 * jeans stays clean.
 * F-Q6: 24–25° double-wool band — row 44 (wool sweater + wool trousers +
 * boots at 24° work) gates to least-bad; single wool / knit+wool stays clean.
 */

const WOOL = (over: Partial<GarmentAttrs> = {}) =>
  ({ fabric: { class: "wool" as const, confidence: 0.9 }, ...over }) as Partial<GarmentAttrs>;
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };

describe("T-303 F-Q5 — date-family sloppy floor (row 33)", () => {
  const graphicTee = g("gt", "top", ["white"], 2, {
    subtype: "t-shirt",
    pattern: "graphic",
    fit: "oversized",
    fabric: { class: "cotton", confidence: 0.9 },
  });
  const baggyJeans = g("bj", "bottom", ["black"], 2, {
    subtype: "jeans",
    fit: "baggy",
    fabric: { class: "denim", confidence: 0.9 },
  });
  const boots = g("bt", "shoes", ["brown"], 3, { subtype: "boot", ...LEATHER });

  it("rejects oversized graphic tee + baggy jeans at date-night from the preferred pool", () => {
    expect(tasteCompatible([graphicTee, baggyJeans, boots], "date-night", 20)).toBe(false);
    expect(tasteCompatible([graphicTee, baggyJeans, boots], "date", 20)).toBe(false);
  });

  it("plain tee + regular jeans at date-night stays clean (only the sloppy combo fails)", () => {
    const plainTee = g("pt", "top", ["white"], 2, {
      subtype: "t-shirt",
      pattern: "solid",
      fit: "regular",
      fabric: { class: "cotton", confidence: 0.9 },
    });
    const regularJeans = g("rj", "bottom", ["black"], 2, {
      subtype: "jeans",
      fit: "regular",
      fabric: { class: "denim", confidence: 0.9 },
    });
    expect(tasteCompatible([plainTee, regularJeans, boots], "date-night", 20)).toBe(true);
  });

  it("is scoped to the date family — same sloppy outfit stays clean at casual", () => {
    expect(tasteCompatible([graphicTee, baggyJeans, boots], "casual", 20)).toBe(true);
  });

  it("only bites at low formality (bodyAvg ≤2); a dressed-up graphic+baggy body passes the floor", () => {
    const f3Tee = g("gt3", "top", ["white"], 3, {
      subtype: "t-shirt",
      pattern: "graphic",
      fit: "oversized",
    });
    const f3Jeans = g("bj3", "bottom", ["black"], 3, { subtype: "jeans", fit: "baggy" });
    expect(tasteCompatible([f3Tee, f3Jeans, boots], "date-night", 20)).toBe(true);
  });

  it("sparse date-night wardrobe falls back to least-bad with the honest note", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: [graphicTee, baggyJeans, boots],
      context: makeContext({ occasion: "date-night", tempC: 20 }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text).toContain("too sloppy for a date");
  });
});

describe("T-303 F-Q6 — 24–25° double-wool heat band (row 44)", () => {
  const woolSweater = g("ws", "top", ["navy"], 3, WOOL({ subtype: "sweater" }));
  const woolTrousers = g("wt", "bottom", ["grey"], 3, WOOL({ subtype: "trousers" }));
  const blackBoots = g("bb", "shoes", ["black"], 3, { subtype: "boot", ...LEATHER });
  const blackBag = g("bg", "accessory", ["black"], 3, { subtype: "bag", ...LEATHER });
  const row44 = [woolSweater, woolTrousers, blackBoots, blackBag];

  it("row 44 counts 3 heavy pieces (2 wool + boot; leather bag skipped) and gates at 24° work", () => {
    expect(heatFabricMismatch(row44, 24)).toBe(3);
    expect(heatFabricMismatch(row44, 25)).toBe(3);
    expect(tasteCompatible(row44, "work", 24)).toBe(false);
  });

  it("below 24° double wool stays clean (band starts at 24°)", () => {
    expect(heatFabricMismatch(row44, 23)).toBe(0);
    expect(tasteCompatible(row44, "work", 23)).toBe(true);
  });

  it("single wool at 24° stays clean", () => {
    const cottonTrousers = g("ct", "bottom", ["grey"], 3, {
      subtype: "trousers",
      fabric: { class: "cotton", confidence: 0.9 },
    });
    const whiteSneakers = g("sn", "shoes", ["white"], 2, {
      subtype: "sneakers",
      fabric: { class: "canvas", confidence: 0.9 },
    });
    expect(heatFabricMismatch([woolSweater, cottonTrousers, whiteSneakers], 24)).toBe(0);
    expect(tasteCompatible([woolSweater, cottonTrousers, whiteSneakers], "work", 24)).toBe(true);
  });

  it("knit+wool at 24° stays clean (borderline rows 43/45 not over-gated)", () => {
    const knitSweater = g("ks", "top", ["cream"], 3, {
      subtype: "sweater",
      fabric: { class: "knit", confidence: 0.9 },
    });
    const outfit = [knitSweater, woolTrousers, blackBoots, blackBag];
    expect(heatFabricMismatch(outfit, 24)).toBe(0);
    expect(tasteCompatible(outfit, "work", 24)).toBe(true);
  });

  it("≥26° keeps the original per-piece count (single wool still counts)", () => {
    expect(heatFabricMismatch([woolSweater], 26)).toBe(1);
    expect(heatFabricMismatch(row44, 26)).toBe(3);
  });

  it("weatherRule adds the heavy-fabrics note at 24° for double wool", () => {
    const ctx = makeContext({ occasion: "work", tempC: 24 });
    const res = weatherRule(row44, { context: ctx } as never);
    expect(res.text.toLowerCase()).toContain("heavy fabrics for the heat");
  });

  it("sparse work-24° wardrobe falls back to least-bad with the heat note", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: row44,
      context: makeContext({ occasion: "work", tempC: 24 }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text.toLowerCase()).toContain("heavy fabrics for the heat");
  });
});
