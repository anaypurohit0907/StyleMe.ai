import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";
import { occasionTastePenalty } from "../src/rules";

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
  item("t", { slot: "top", colors: ["pink"], formality: 3, subtype: "blouse" }),
  item("b", { slot: "bottom", colors: ["green"], formality: 3, subtype: "skirt" }),
  item("s", { slot: "shoes", colors: ["white"], formality: 2, subtype: "sneakers" }),
];
const coherent = [
  item("t2", { slot: "top", colors: ["cream"], formality: 3, subtype: "blouse" }),
  item("b2", { slot: "bottom", colors: ["navy"], formality: 3, subtype: "skirt" }),
  item("s2", { slot: "shoes", colors: ["tan"], formality: 2, subtype: "sneakers" }),
];

/**
 * T-325 — batch-08 F-T4: least-bad loud-pair weight bump + photoshoot scope.
 * Sparse travel 15° pink+green (batch-06-regen-v2 #81) and photoshoot 21°
 * pink+green (batch-08 row 64) must be demoted with the clash named; the
 * preferred pool stays untouched (uniqueness-safe).
 */
describe("T-325 F-T4 least-bad loud-pair weight bump", () => {
  it("travel 15° least-bad pink+green now carries +3.5 and names the clash", () => {
    const pen = occasionTastePenalty(pinkGreen, "travel", 15, true);
    expect(pen.penalty).toBeGreaterThanOrEqual(3.5);
    expect(pen.notes).toContain("loud complementary clash for travel");
  });

  it("photoshoot 21° least-bad pink+green is demoted too (party family, least-bad only)", () => {
    const pen = occasionTastePenalty(pinkGreen, "photoshoot", 21, true);
    expect(pen.penalty).toBeGreaterThanOrEqual(3.5);
    expect(pen.notes).toContain("loud complementary clash for photoshoot");
    // Normal pass unchanged: party family deliberately allows loud pairs.
    expect(occasionTastePenalty(pinkGreen, "photoshoot", 21).penalty).toBe(0);
    expect(tasteCompatible(pinkGreen, "photoshoot", 21)).toBe(true);
  });

  it("coherent least-bad fallback is unaffected", () => {
    const pen = occasionTastePenalty(coherent, "photoshoot", 21, true);
    expect(pen.penalty).toBe(0);
    expect(pen.notes.join(" ")).not.toContain("loud complementary clash");
  });

  it("loud pair ranks below coherent fallback when both are in the least-bad pool", () => {
    const loud = occasionTastePenalty(pinkGreen, "photoshoot", 21, true).penalty;
    const ok = occasionTastePenalty(coherent, "photoshoot", 21, true).penalty;
    expect(loud).toBeGreaterThan(ok + 3.0);
  });

  it("sparse photoshoot pink+green still returns a least-bad outfit with the clash named", () => {
    const res = recommend({
      userId: "t325-sparse",
      wardrobe: pinkGreen,
      context: {
        occasion: "photoshoot",
        mood: "none",
        weather: { tempC: 21, isRaining: false },
        now: Date.UTC(2026, 11, 24),
      },
      prefs: emptyPreference(),
      topK: 3,
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    expect(res.outfits[0]!.reasons.some((r) => /loud complementary clash for photoshoot/i.test(r.text))).toBe(true);
  });

  it("hot errands still uses the existing 3.5 note once (no double penalty)", () => {
    const pen = occasionTastePenalty(pinkGreen, "errands", 30);
    expect(pen.notes).toContain("loud complementary clash for hot errands");
    expect(pen.notes.join(" ")).not.toContain("loud complementary clash for errands");
  });
});
