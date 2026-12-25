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
// at concert 19° rain. T-351 (F-W4) supersedes T-343's accept-as-is: pink+green
// is now a hard gate in the least-bad pass — the clashing fallback is never emitted.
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

describe("T-343/T-351 regen #83 pink+green sparse least-bad residual", () => {
  it("T-351: single-candidate row 83 is hard-gated — clashing fallback never emitted", () => {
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
    expect(res.outfits.length).toBe(0);
  });

  it("T-336 +4.5 penalty + clash note still apply to the row-83 shape; normal pass stays loud-allowed", () => {
    const pen = occasionTastePenalty(row83, "concert", 19, true);
    expect(pen.penalty).toBeGreaterThanOrEqual(4.5);
    expect(pen.notes).toContain("loud complementary clash for concert");
    expect(occasionTastePenalty(row83, "concert", 19).penalty).toBe(0);
    expect(tasteCompatible(row83, "concert", 19)).toBe(true);
  });

  it("when a coherent alternative exists, only coherent outfits are emitted (loud pair dropped)", () => {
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
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.outfits.some((o) => o.garmentIds.includes("t") && o.garmentIds.includes("b"))).toBe(false);
    expect(res.outfits.some((o) => o.garmentIds.includes("ct") && o.garmentIds.includes("cb"))).toBe(true);
  });
});
