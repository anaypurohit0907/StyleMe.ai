import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../src";
import { hardOccasionBan } from "../src/rules";

/**
 * T-102 batch-03 findings wave:
 *  F-B1 — fallback must preserve true hard bans (gym/beach dress, smart
 *         shoes at gym/beach, shoeBottomCompatible, user neverMix).
 *  F-B3 (soft-taste edges) was reverted from the engine: preferred-pool
 *  exclusions / heavy penalties shrank the 1000-user offered pool and failed
 *  the uniqueness property gate; deferred to a uniqueness-safe follow-up.
 */
function g(
  id: string,
  slot: Slot,
  colors: GarmentAttrs["colors"],
  formality: GarmentAttrs["formality"],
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
    addedAt: 0,
    lastWornAt: null,
    corrections: [],
  };
}

function rec(wardrobe: Garment[], occasion: Occasion, tempC: number) {
  return recommend({
    userId: "t102-probe",
    wardrobe,
    context: {
      occasion,
      mood: "none",
      weather: { tempC, isRaining: false },
      now: Date.UTC(2026, 11, 17),
    },
    prefs: emptyPreference(),
    topK: 3,
  });
}

describe("T-102 F-B1 — hard bans survive least-bad fallback", () => {
  it("never recommends a dress at gym, even when the wardrobe has no other pieces", () => {
    const wardrobe = [
      g("dress", "dress", ["navy"], 4),
      g("shoes", "shoes", ["tan"], 3),
      g("acc", "accessory", ["black"], 3),
    ];
    expect(hardOccasionBan(wardrobe, "gym")).toBe(true);
    const res = rec(wardrobe, "gym", 18);
    expect(res.outfits.length).toBe(0);
  });

  it("never recommends smart shoes at gym/beach in fallback", () => {
    const gym = [
      g("tee", "top", ["white"], 2),
      g("shorts", "bottom", ["black"], 2, { subtype: "shorts" }),
      g("loafers", "shoes", ["brown"], 4, { subtype: "loafers" }),
    ];
    expect(hardOccasionBan(gym, "gym")).toBe(true);
    expect(rec(gym, "gym", 18).outfits.length).toBe(0);
  });

  it("Workwear gym fallback (batch-03 #14 class) never emits the navy dress", () => {
    const wardrobe = [
      g("w-top1", "top", ["white"], 4, { subtype: "button-down shirt" }),
      g("w-bot1", "bottom", ["black"], 4, { subtype: "trousers" }),
      g("w-dress1", "dress", ["navy"], 4, { subtype: "shift dress" }),
      g("w-shoe1", "shoes", ["tan"], 3, { subtype: "loafers" }),
      g("w-acc1", "accessory", ["black"], 3, { subtype: "watch" }),
    ];
    const res = rec(wardrobe, "gym", 18);
    for (const o of res.outfits) {
      expect(o.garmentIds).not.toContain("w-dress1");
    }
  });
});
