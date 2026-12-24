import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { occasionTastePenalty, tasteCompatible } from "../src/rules";
import { recommend } from "../src";

/**
 * T-319 — Anay F-S4 (batch-06 regen row 79): least-bad coherence demotion for
 * loud complementary pairs in sparse fallback rows. Row 79 travel 15° sparse
 * probe: pink t-shirt + green shorts + white sneakers.
 */

function item(id: string, over: Partial<GarmentAttrs>): Garment {
  return {
    id,
    attrs: {
      slot: "top",
      colors: ["black"],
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

const pinkGreen = [
  item("t", { slot: "top", colors: ["pink"], formality: 2, subtype: "t-shirt" }),
  item("b", { slot: "bottom", colors: ["green"], formality: 2, subtype: "shorts" }),
  item("s", { slot: "shoes", colors: ["white"], formality: 2, subtype: "sneakers" }),
];

const coherent = [
  item("t2", { slot: "top", colors: ["cream"], formality: 2, subtype: "t-shirt" }),
  item("b2", { slot: "bottom", colors: ["blue"], formality: 2, subtype: "jeans" }),
  item("s2", { slot: "shoes", colors: ["tan"], formality: 2, subtype: "sandals" }),
];

describe("T-319 least-bad loud complementary demotion (F-S4)", () => {
  it("travel 15° pink+green least-bad gets +2.0 penalty and names the clash", () => {
    const pen = occasionTastePenalty(pinkGreen, "travel", 15, true);
    expect(pen.penalty).toBeGreaterThanOrEqual(2.0);
    expect(pen.notes.join(" ")).toContain("loud complementary clash for travel");
    // Preferred pool still rejects it (T-300 gate untouched).
    expect(tasteCompatible(pinkGreen, "travel", 15)).toBe(false);
    // T-319 scoping: normal (non-least-bad) pass is unchanged — the penalty
    // only runs on the least-bad fallback pass so uniqueness spread holds.
    expect(occasionTastePenalty(pinkGreen, "travel", 15).penalty).toBe(0);
  });

  it("sparse 3-piece travel pink+green still returns a least-bad outfit with the clash named", () => {
    const res = recommend({
      userId: "t319-sparse",
      wardrobe: pinkGreen,
      context: {
        occasion: "travel",
        mood: "none",
        weather: { tempC: 15, isRaining: false },
        now: Date.UTC(2026, 11, 24),
      },
      prefs: emptyPreference(),
      topK: 3,
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    expect(res.outfits[0]!.reasons.some((r) => /loud complementary clash for travel/i.test(r.text))).toBe(true);
  });

  it("coherent sparse travel fallback is unaffected (no loud-pair penalty)", () => {
    const pen = occasionTastePenalty(coherent, "travel", 15, true);
    expect(pen.penalty).toBe(0);
    expect(pen.notes.join(" ")).not.toContain("loud complementary clash");
  });

  it("errands (non-travel) loud pair is also demoted with the occasion word", () => {
    const pen = occasionTastePenalty(pinkGreen, "errands", 15, true);
    expect(pen.penalty).toBeGreaterThanOrEqual(2.0);
    expect(pen.notes.join(" ")).toContain("loud complementary clash for errands");
  });

  it("hot errands keeps the existing 3.5 penalty/note (no double penalty)", () => {
    const pen = occasionTastePenalty(pinkGreen, "errands", 30);
    expect(pen.penalty).toBeGreaterThanOrEqual(3.5);
    expect(pen.penalty).toBeLessThan(5.0);
    expect(pen.notes.join(" ")).toContain("loud complementary clash for hot errands");
    expect(pen.notes.join(" ")).not.toContain("loud complementary clash for errands");
  });

  it("casual/date T-231 behavior unchanged (casual pink+green penalty stays 0)", () => {
    const casual = occasionTastePenalty(pinkGreen, "casual", 14);
    expect(casual.penalty).toBe(0);
    const party = occasionTastePenalty(pinkGreen, "party", 20);
    expect(party.penalty).toBe(0);
  });

  it("least-bad ranking prefers coherent colors over the loud pair when both fall back", () => {
    // All-f4 errands wardrobe: preferred pool empty (formality), so both
    // candidates reach least-bad; the loud pair must rank below the coherent.
    const loudF4 = [
      item("lt", { slot: "top", colors: ["pink"], formality: 4, subtype: "blouse" }),
      item("lb", { slot: "bottom", colors: ["green"], formality: 4, subtype: "trousers" }),
      item("ls", { slot: "shoes", colors: ["white"], formality: 4, subtype: "sneakers" }),
    ];
    const coherentF4 = [
      item("ct", { slot: "top", colors: ["black"], formality: 4, subtype: "blouse" }),
      item("cb", { slot: "bottom", colors: ["black"], formality: 4, subtype: "trousers" }),
      item("cs", { slot: "shoes", colors: ["white"], formality: 4, subtype: "sneakers" }),
    ];
    const res = recommend({
      userId: "t319-rank",
      wardrobe: [...loudF4, ...coherentF4],
      context: {
        occasion: "travel",
        mood: "none",
        weather: { tempC: 15, isRaining: false },
        now: Date.UTC(2026, 11, 24),
      },
      prefs: emptyPreference(),
      topK: 5,
    });
    expect(res.meta.leastBadFallback).toBe(true);
    expect(res.outfits.length).toBeGreaterThan(1);
    const idxLoud = res.outfits.findIndex((o) => o.garmentIds.includes("lt"));
    const idxCoherent = res.outfits.findIndex((o) => o.garmentIds.includes("ct"));
    expect(idxLoud).toBeGreaterThanOrEqual(0);
    expect(idxCoherent).toBeGreaterThanOrEqual(0);
    expect(idxCoherent).toBeLessThan(idxLoud);
  });
});
