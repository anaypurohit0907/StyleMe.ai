import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";
import { DATE_WARM_MIN_TEMP, occasionTastePenalty } from "../src/rules";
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
    addedAt: Date.UTC(2026, 11, 1),
  };
}

const COTTON = { fabric: { class: "cotton" as const, confidence: 0.9 } };
const DENIM = { fabric: { class: "denim" as const, confidence: 0.9 } };
const KNIT = { fabric: { class: "knit" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };
const VELVET = { fabric: { class: "velvet" as const, confidence: 0.9 } };

/**
 * T-332 — batch-09 F-U2: date 24° temperature-coupled formality ceiling.
 * Rows 9 (velvet dress+loafers), 26 (tee+joggers+boots), 27 (knit+shorts+
 * boots), 46 (knit+jeans+boots+knit scarf), 47 (f1 tee+jeans+running shoes+
 * knit scarf). Clean blouse+jeans+loafers stays clean; date 20° untouched.
 */
describe("T-332 F-U2 warm-date (24°) ceiling", () => {
  const teeF2 = g("t1", "top", ["black"], 2, { subtype: "t-shirt", fit: "slim", ...COTTON });
  const teeF1 = g("t2", "top", ["teal"], 1, { subtype: "t-shirt", ...COTTON });
  const blouseF3 = g("t3", "top", ["white"], 3, { subtype: "blouse" });
  const knitSweater = g("t4", "top", ["grey"], 2, { subtype: "sweater", fit: "relaxed", ...KNIT });
  const joggers = g("b1", "bottom", ["black"], 2, { subtype: "joggers", ...COTTON });
  const shorts = g("b2", "bottom", ["green"], 2, { subtype: "shorts", ...COTTON });
  const jeans = g("b3", "bottom", ["blue"], 2, { subtype: "jeans", fit: "relaxed", ...DENIM });
  const velvetDress = g("d1", "dress", ["red"], 4, { subtype: "dress", fit: "slim", ...VELVET });
  const boots = g("s1", "shoes", ["black"], 3, { subtype: "boot", ...LEATHER });
  const loafers = g("s2", "shoes", ["black"], 3, { subtype: "loafers", ...LEATHER });
  const runningShoes = g("s3", "shoes", ["white"], 1, { subtype: "running shoes", ...COTTON });
  const knitScarf = g("a1", "accessory", ["grey"], 2, { subtype: "scarf", ...KNIT });
  const canvasBag = g("a2", "accessory", ["black"], 2, { subtype: "bag" });

  it("row 9 velvet dress + loafers at 24° fails clean date with too-warm note", () => {
    const outfit = [velvetDress, loafers, g("a3", "accessory", ["brown"], 3, { subtype: "belt", ...LEATHER })];
    expect(tasteCompatible(outfit, "date", 24)).toBe(false);
    expect(occasionTastePenalty(outfit, "date", 24).notes).toContain("too warm for a date");
  });

  it("rows 26/27/46/47 low-formality + boots/knit scarf fail clean date at 24°", () => {
    const row26 = [teeF2, joggers, boots, canvasBag];
    expect(tasteCompatible(row26, "date", 24)).toBe(false);
    const pen26 = occasionTastePenalty(row26, "date", 24);
    expect(pen26.notes).toContain("too casual for a date");
    expect(pen26.notes).toContain("too warm for a date");

    const row27 = [knitSweater, shorts, boots, canvasBag];
    expect(tasteCompatible(row27, "date", 24)).toBe(false);

    const row46 = [knitSweater, jeans, boots, knitScarf];
    expect(tasteCompatible(row46, "date", 24)).toBe(false);

    const row47 = [teeF1, jeans, runningShoes, knitScarf];
    expect(tasteCompatible(row47, "date", 24)).toBe(false);
    expect(occasionTastePenalty(row47, "date", 24).notes).toContain("too casual for a date");
    expect(occasionTastePenalty(row47, "date", 24).notes).toContain("too warm for a date");
  });

  it("clean date 24°: blouse + jeans + loafers passes; dress + heels passes", () => {
    const clean = [blouseF3, jeans, loafers];
    expect(tasteCompatible(clean, "date", 24)).toBe(true);
    expect(occasionTastePenalty(clean, "date", 24).notes).toEqual([]);
    const dressHeels = [g("d2", "dress", ["black"], 4, { subtype: "dress" }), g("s4", "shoes", ["black"], 4, { subtype: "heels" })];
    expect(tasteCompatible(dressHeels, "date", 24)).toBe(true);
  });

  it("boundary: 23° unaffected; 24–25° ceiling; ≥26° hands off to T-226 heat rules", () => {
    const row26 = [teeF2, joggers, boots, canvasBag];
    const lowFormal = [teeF2, joggers, g("s2b", "shoes", ["black"], 3, { subtype: "loafers" })];
    expect(DATE_WARM_MIN_TEMP).toBe(24);
    expect(tasteCompatible(row26, "date", 23)).toBe(true);
    expect(tasteCompatible(row26, "date", 24)).toBe(false);
    expect(tasteCompatible(lowFormal, "date", 25)).toBe(false);
    // ≥26° is T-226's heat-fabric axis; the 24–25° warm-date ceiling stops
    // so the 26°+ heavy rules + uniqueness spread are untouched.
    expect(tasteCompatible(lowFormal, "date", 26)).toBe(true);
  });

  it("date-night 20° unaffected; non-date contexts unaffected (casual tee+joggers 24° clean)", () => {
    const row26 = [teeF2, joggers, boots, canvasBag];
    expect(tasteCompatible([teeF2, jeans, loafers], "date-night", 20)).toBe(true);
    expect(tasteCompatible(row26, "casual", 24)).toBe(true);
    // Scope fix: coffee/brunch share the date family but are daytime-casual —
    // the warm-date ceiling must not leak there.
    expect(tasteCompatible([teeF2, joggers, boots, canvasBag], "coffee", 24)).toBe(true);
    expect(tasteCompatible([teeF2, joggers, boots, canvasBag], "brunch", 24)).toBe(true);
  });

  it("T-226 boundary preserved: date 25° wool top + f2 bottom stays clean", () => {
    const woolTop = g("wt", "top", ["white"], 2, { subtype: "sweater", ...KNIT });
    const bottom = g("wb", "bottom", ["blue"], 2, { subtype: "trousers" });
    expect(tasteCompatible([woolTop, bottom], "date", 25)).toBe(true);
  });

  it("sparse warm-date wardrobe falls back to least-bad with the notes", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: [teeF1, jeans, runningShoes, knitScarf],
      context: makeContext({ occasion: "date", tempC: 24 }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text).toContain("too casual for a date");
  });
});
