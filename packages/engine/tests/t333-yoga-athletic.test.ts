import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";
import { occasionTastePenalty } from "../src/rules";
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
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };
const CANVAS = { fabric: { class: "canvas" as const, confidence: 0.9 } };
const KNIT = { fabric: { class: "knit" as const, confidence: 0.9 } };

/**
 * T-333 — batch-09 F-U3: yoga athletic context.
 * Rows 53/54 yoga 21°: teal tee + shorts/leggings + leather sneakers + knit
 * scarf → clean. Yoga gate rejects scarves + leather/suede shoes; canvas
 * sneakers + tee + leggings stay clean; gym/beach unaffected.
 */
describe("T-333 F-U3 yoga athletic gate", () => {
  const tee = g("t", "top", ["teal"], 1, { subtype: "t-shirt", ...COTTON });
  const shorts = g("b", "bottom", ["grey"], 2, { subtype: "shorts", ...COTTON });
  const leggings = g("b2", "bottom", ["black"], 1, { subtype: "leggings", fit: "skin-tight", ...KNIT });
  const leatherSneakers = g("s", "shoes", ["black"], 2, { subtype: "sneakers", ...LEATHER });
  const canvasSneakers = g("s2", "shoes", ["white"], 2, { subtype: "sneakers", ...CANVAS });
  const scarf = g("a", "accessory", ["grey"], 2, { subtype: "scarf", ...KNIT });

  it("row 53/54 shapes: leather sneakers + knit scarf fail yoga with both notes", () => {
    for (const bottom of [shorts, leggings]) {
      const outfit = [tee, bottom, leatherSneakers, scarf];
      expect(tasteCompatible(outfit, "yoga", 21)).toBe(false);
      const pen = occasionTastePenalty(outfit, "yoga", 21);
      expect(pen.notes).toContain("leave the scarf off the mat");
      expect(pen.notes).toContain("not yoga footwear");
      expect(pen.penalty).toBeGreaterThanOrEqual(2.8);
    }
  });

  it("scarf alone fails yoga; leather sneakers alone fail yoga", () => {
    expect(tasteCompatible([tee, shorts, canvasSneakers, scarf], "yoga", 21)).toBe(false);
    expect(occasionTastePenalty([tee, shorts, canvasSneakers, scarf], "yoga", 21).notes).toEqual(["leave the scarf off the mat"]);
    expect(tasteCompatible([tee, shorts, leatherSneakers], "yoga", 21)).toBe(false);
    expect(occasionTastePenalty([tee, shorts, leatherSneakers], "yoga", 21).notes).toEqual(["not yoga footwear"]);
  });

  it("yoga clean: tee + leggings + canvas sneakers passes", () => {
    expect(tasteCompatible([tee, leggings, canvasSneakers], "yoga", 21)).toBe(true);
    expect(occasionTastePenalty([tee, leggings, canvasSneakers], "yoga", 21).notes).toEqual([]);
  });

  it("gym is unaffected by the yoga-only scarf/leather checks (gym T-323 rules intact)", () => {
    // Leather sneakers at gym 22° stay clean (T-323 only gated sandals/hats).
    expect(tasteCompatible([tee, shorts, leatherSneakers], "gym", 22)).toBe(true);
    // Sandals at yoga still caught by T-323 gym gate (family gym).
    const sandals = g("s3", "shoes", ["tan"], 2, { subtype: "sandals", ...LEATHER });
    expect(tasteCompatible([tee, shorts, sandals], "yoga", 21)).toBe(false);
    expect(occasionTastePenalty([tee, shorts, sandals], "yoga", 21).notes).toContain("not gym footwear");
  });

  it("sparse row-53 wardrobe falls back to least-bad with the notes", () => {
    const res = recommend({
      userId: "u1",
      wardrobe: [tee, shorts, leatherSneakers, scarf],
      context: makeContext({ occasion: "yoga", tempC: 21 }),
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text).toContain("leave the scarf off the mat");
  });
});
