import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";
import { occasionTastePenalty, hasOpenRainShoes, rainShoeMismatch } from "../src/rules";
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
  } as Garment;
}

const COTTON = { fabric: { class: "cotton" as const, confidence: 0.9 } };
const KNIT = { fabric: { class: "knit" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };

/**
 * T-350 — batch-11 F-W2 (Anay rows 35/56/57/82/90): rainy-day 24° rain.
 * (a) sandals in rain fail preferred at ANY temperature — the gate is
 *     temp-blind; rainShoeMismatch keeps its temp-weighted penalty for
 *     least-bad scoring (cold 0.35 / hot 0.15);
 * (b) knit sweater over shorts at rainy-day 20–25° fails preferred
 *     (T-340 scope extended from casual to rainy-day) and carries the
 *     existing "a sweater with shorts mixes seasons" note in least-bad.
 */
describe("T-350 F-W2 warm rain", () => {
  const tee = g("t", "top", ["white"], 2, { subtype: "t-shirt", ...COTTON });
  const sweater = g("k", "top", ["grey"], 2, { subtype: "sweater", ...KNIT });
  const shorts = g("b", "bottom", ["cream"], 2, { subtype: "shorts", ...COTTON });
  const trousers = g("j", "bottom", ["blue"], 2, { subtype: "jeans", ...COTTON });
  const sandals = g("s", "shoes", ["tan"], 2, { subtype: "sandals", ...LEATHER });
  const boots = g("sh", "shoes", ["black"], 3, { subtype: "boot", ...LEATHER });

  describe("hasOpenRainShoes (temp-blind rain gate)", () => {
    it("sandals in rain are open rain shoes at ANY temp: 10°, 24°, 30°", () => {
      expect(hasOpenRainShoes([sandals], true)).toBe(true);
      expect(hasOpenRainShoes([tee, shorts, sandals], true)).toBe(true);
    });

    it("heels count; boots/sneakers do not", () => {
      const heels = g("h", "shoes", ["black"], 4, { subtype: "heels" });
      expect(hasOpenRainShoes([heels], true)).toBe(true);
      expect(hasOpenRainShoes([boots], true)).toBe(false);
      expect(hasOpenRainShoes([g("sn", "shoes", ["white"], 2, { subtype: "sneakers" })], true)).toBe(false);
    });

    it("no rain → never gated, regardless of shoes", () => {
      expect(hasOpenRainShoes([sandals], false)).toBe(false);
      expect(hasOpenRainShoes([], true)).toBe(false);
    });

    it("rainShoeMismatch keeps its temp-weighted penalty (scoring unchanged)", () => {
      expect(rainShoeMismatch([sandals], true, 10)).toBe(0.35);
      expect(rainShoeMismatch([sandals], true, 24)).toBe(0.15);
      expect(rainShoeMismatch([sandals], false, 10)).toBe(0);
    });
  });

  describe("(a) rain sandals fail preferred at any temp — rows 35/57/90", () => {
    it("row-35 shape: linen dress + sandals at rainy-day 24° rain fails preferred", () => {
      const dress = g("d", "dress", ["white"], 2, { subtype: "dress" });
      expect(tasteCompatible([dress, sandals], "rainy-day", 24, true)).toBe(false);
    });

    it("row-90 shape: sparse tee + shorts + sandals at rainy-day 24° rain fails preferred", () => {
      expect(tasteCompatible([tee, shorts, sandals], "rainy-day", 24, true)).toBe(false);
    });

    it("cold rain still gated (10° — pre-T-350 behavior preserved)", () => {
      expect(tasteCompatible([tee, shorts, sandals], "rainy-day", 10, true)).toBe(false);
    });

    it("closed shoes in warm rain stay clean (row 56's boots)", () => {
      expect(tasteCompatible([sweater, shorts, boots], "rainy-day", 24, true)).toBe(false); // knit+shorts part (b)
      expect(tasteCompatible([tee, shorts, boots], "rainy-day", 24, true)).toBe(true);
    });

    it("DRY hot sandals stay clean at casual/beach (softness is rain-only)", () => {
      expect(tasteCompatible([tee, shorts, sandals], "casual", 26, false)).toBe(true);
      expect(tasteCompatible([tee, shorts, sandals], "beach", 28, false)).toBe(true);
    });

    it("sparse row-90 wardrobe falls back to least-bad with the open-shoes note", () => {
      const res = recommend({
        userId: "u1",
        wardrobe: [tee, shorts, sandals],
        context: makeContext({ occasion: "rainy-day", tempC: 24, isRaining: true }),
        prefs: emptyPreference(),
      });
      expect(res.outfits.length).toBeGreaterThan(0);
      expect(res.meta.leastBadFallback).toBe(true);
      const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
      expect(text.toLowerCase()).toContain("open shoes");
    });
  });

  describe("(b) knit over shorts at rainy-day 20–25° — rows 56/82", () => {
    it("row-56/82 shape: knit sweater + shorts at rainy-day 24° fails preferred", () => {
      expect(tasteCompatible([sweater, shorts, boots], "rainy-day", 24, true)).toBe(false);
      expect(tasteCompatible([sweater, shorts, g("sn", "shoes", ["black"], 1, { subtype: "sneakers" })], "rainy-day", 24, true)).toBe(false);
    });

    it("cold sweater + trousers at rainy-day stays clean", () => {
      expect(tasteCompatible([sweater, trousers, boots], "rainy-day", 24, true)).toBe(true);
    });

    it("tee + shorts at rainy-day stays clean (no winter top)", () => {
      expect(tasteCompatible([tee, shorts, boots], "rainy-day", 24, true)).toBe(true);
    });

    it("casual knit+shorts still gated (T-340 non-regression)", () => {
      expect(tasteCompatible([sweater, shorts, boots], "casual", 23, false)).toBe(false);
    });

    it("least-bad carries the mixed-seasons note at rainy-day", () => {
      const pen = occasionTastePenalty([sweater, shorts, boots], "rainy-day", 24, true);
      expect(pen.notes).toContain("a sweater with shorts mixes seasons");
      expect(pen.penalty).toBeGreaterThanOrEqual(2.4);
    });

    it("occasion-scope control: travel 24° rain knit+shorts stays clean (scope is casual+rainy-day only)", () => {
      // 24° avoids T-226 heat (<26) and T-317/T-299 cold/rain shorts (>20);
      // travel occasion is outside the T-340/T-350 scope strings.
      expect(tasteCompatible([sweater, shorts, boots], "travel", 24, true)).toBe(true);
      // 19° rainy-day knit+shorts DOES fail — but via T-317 (rain widens the
      // cold-shorts gap to 20°), not via this extension: ecosystem-consistent.
      expect(tasteCompatible([sweater, shorts, boots], "rainy-day", 19, true)).toBe(false);
    });
  });
});
