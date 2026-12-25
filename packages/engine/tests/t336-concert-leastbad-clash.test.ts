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

// Row 76 shape: concert 19° rain least-bad pink tee + green shorts + white sneakers.
const concertPinkGreen = [
  item("t", { slot: "top", colors: ["pink"], formality: 2, subtype: "t-shirt" }),
  item("b", { slot: "bottom", colors: ["green"], formality: 2, subtype: "shorts" }),
  item("s", { slot: "shoes", colors: ["white"], formality: 2, subtype: "sneakers" }),
];
const coherent = [
  item("t2", { slot: "top", colors: ["black"], formality: 2, subtype: "t-shirt" }),
  item("b2", { slot: "bottom", colors: ["blue"], formality: 2, subtype: "jeans" }),
  item("s2", { slot: "shoes", colors: ["white"], formality: 2, subtype: "sneakers" }),
];

/**
 * T-336 — Anay F-U6 (batch-09 row 76): concert least-bad pink+green still
 * thumbs-down after T-325. Concert maps to party family, where T-325's
 * hasLeastBadLoudPair excluded loud pairs; now party-family least-bad rows
 * demote loud pairs with a stronger +4.5 weight (normal pass untouched).
 */
describe("T-336 F-U6 concert least-bad loud-pair demotion", () => {
  it("concert 19° least-bad pink+green gets +4.5 and names the concert clash", () => {
    const pen = occasionTastePenalty(concertPinkGreen, "concert", 19, true);
    expect(pen.penalty).toBeGreaterThanOrEqual(4.5);
    expect(pen.notes).toContain("loud complementary clash for concert");
    // Normal (preferred) pass unchanged: party family allows loud color play.
    expect(occasionTastePenalty(concertPinkGreen, "concert", 19).penalty).toBe(0);
    expect(tasteCompatible(concertPinkGreen, "concert", 19)).toBe(true);
  });

  it("other party-family least-bad contexts (night-out, party) also demote loud pairs", () => {
    for (const occasion of ["night-out", "party", "photoshoot"] as const) {
      const pen = occasionTastePenalty(concertPinkGreen, occasion, 20, true);
      expect(pen.penalty).toBeGreaterThanOrEqual(4.5);
      expect(pen.notes.join(" ")).toContain(`loud complementary clash for ${occasion.replace(/-/g, " ")}`);
    }
  });

  it("coherent least-bad fallback is unaffected", () => {
    const pen = occasionTastePenalty(coherent, "concert", 19, true);
    expect(pen.penalty).toBe(0);
    expect(pen.notes.join(" ")).not.toContain("loud complementary clash");
  });

  it("stronger weight ranks loud pair clearly below coherent fallback", () => {
    const loud = occasionTastePenalty(concertPinkGreen, "concert", 19, true).penalty;
    const ok = occasionTastePenalty(coherent, "concert", 19, true).penalty;
    expect(loud).toBeGreaterThan(ok + 4.0);
  });

  it("sparse concert pink+green still returns a least-bad outfit with the clash named", () => {
    const res = recommend({
      userId: "t336-sparse",
      wardrobe: concertPinkGreen,
      context: {
        occasion: "concert",
        mood: "none",
        weather: { tempC: 19, isRaining: true },
        now: Date.UTC(2026, 11, 25),
      },
      prefs: emptyPreference(),
      topK: 3,
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    expect(res.outfits[0]!.reasons.some((r) => /loud complementary clash for concert/i.test(r.text))).toBe(true);
  });

  it("travel/photoshoot least-bad loud pairs keep their clash note at the stronger weight", () => {
    expect(occasionTastePenalty(concertPinkGreen, "travel", 15, true).penalty).toBeGreaterThanOrEqual(4.5);
    expect(occasionTastePenalty(concertPinkGreen, "photoshoot", 21, true).penalty).toBeGreaterThanOrEqual(4.5);
  });
});
