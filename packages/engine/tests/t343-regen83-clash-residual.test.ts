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

// Exact regen #83 sparse wardrobe: pink tee + green shorts + white sneakers
// at concert 19° rain. Only one valid top+bottom+shoes outfit exists.
const row83 = [
  item("t", { slot: "top", colors: ["pink"], formality: 2, subtype: "t-shirt" }),
  item("b", { slot: "bottom", colors: ["green"], formality: 2, subtype: "shorts" }),
  item("s", { slot: "shoes", colors: ["white"], formality: 2, subtype: "sneakers" }),
];

// Add a coherent alternative (black tee + blue jeans + white sneakers).
const withCoherent = [
  ...row83,
  item("ct", { slot: "top", colors: ["black"], formality: 2, subtype: "t-shirt" }),
  item("cb", { slot: "bottom", colors: ["blue"], formality: 2, subtype: "jeans" }),
];

describe("T-343 regen #83 pink+green sparse least-bad residual", () => {
  it("single-candidate row 83 stays least-bad with explicit clash note (never dropped)", () => {
    const res = recommend({
      userId: "t343-row83",
      wardrobe: row83,
      context: {
        occasion: "concert",
        mood: "none",
        weather: { tempC: 19, isRaining: true },
        now: Date.UTC(2026, 11, 25),
      },
      prefs: emptyPreference(),
      topK: 3,
    });
    expect(res.outfits.length).toBe(1);
    expect(res.meta.leastBadFallback).toBe(true);
    expect(res.outfits[0]!.garmentIds).toEqual(["t", "b", "s"]);
    expect(res.outfits[0]!.reasons.some((r) => /loud complementary clash for concert/i.test(r.text))).toBe(true);
  });

  it("T-336 +4.5 penalty + clash note apply to the row-83 shape; normal pass stays loud-allowed", () => {
    const pen = occasionTastePenalty(row83, "concert", 19, true);
    expect(pen.penalty).toBeGreaterThanOrEqual(4.5);
    expect(pen.notes).toContain("loud complementary clash for concert");
    expect(occasionTastePenalty(row83, "concert", 19).penalty).toBe(0);
    expect(tasteCompatible(row83, "concert", 19)).toBe(true);
  });

  it("when a coherent alternative exists, the loud pair ranks last (worst-case fallback)", () => {
    const res = recommend({
      userId: "t343-ranked",
      wardrobe: withCoherent,
      context: {
        occasion: "concert",
        mood: "none",
        weather: { tempC: 19, isRaining: true },
        now: Date.UTC(2026, 11, 25),
      },
      prefs: emptyPreference(),
      topK: 5,
    });
    const loudIdx = res.outfits.findIndex((o) => o.garmentIds.includes("t") && o.garmentIds.includes("b"));
    const coherentIdx = res.outfits.findIndex((o) => o.garmentIds.includes("ct") && o.garmentIds.includes("cb"));
    expect(loudIdx).toBeGreaterThanOrEqual(0);
    expect(coherentIdx).toBeGreaterThanOrEqual(0);
    expect(coherentIdx).toBeLessThan(loudIdx);
  });
});
