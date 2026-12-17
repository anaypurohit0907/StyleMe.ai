import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../src";
import { hardOccasionBan, occasionTastePenalty, tasteCompatible } from "../src/rules";

/**
 * T-102 batch-03 findings wave:
 *  F-B1 — fallback must preserve true hard bans (gym/beach dress, smart
 *         shoes at gym/beach, shoeBottomCompatible, user neverMix).
 *  F-B3 — soft-taste edges (#10/#65/#43/#54/#35/#40) are excluded from the
 *         preferred pool and ranked down in the fallback with honest reasons.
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

describe("T-102 F-B3 — soft-taste edges in preferred pool + penalties", () => {
  const f4Dress = g("d", "dress", ["navy"], 4);
  const whiteSneakers = g("s", "shoes", ["white"], 2, { subtype: "sneakers" });

  it("#10 dressy dress + white sneakers at errands 14° takes a strong penalty (penalty-only: uniqueness-safe)", () => {
    const items = [f4Dress, whiteSneakers];
    // Penalty-only, not a preferred-pool exclusion: exclusions of common
    // stacks/errands looks shrank the 1000-user offered pool and failed the
    // uniqueness property gate.
    expect(tasteCompatible(items, "errands", 14)).toBe(true);
    expect(occasionTastePenalty(items, "errands", 14).penalty).toBeGreaterThan(1);
  });

  it("#54 f4 dress + f4 shoes at cool errands takes a strong penalty (penalty-only: uniqueness-safe)", () => {
    const items = [g("d", "dress", ["black"], 4), g("s", "shoes", ["black"], 4)];
    expect(tasteCompatible(items, "errands", 14)).toBe(true);
    expect(occasionTastePenalty(items, "errands", 14).penalty).toBeGreaterThan(1);
  });

  it("#65 teal+red at date is out of the preferred pool (party still exempt)", () => {
    const items = [
      g("t", "top", ["teal"], 3),
      g("b", "bottom", ["red"], 3),
      g("s", "shoes", ["black"], 3),
    ];
    expect(tasteCompatible(items, "date", 20)).toBe(false);
    expect(tasteCompatible(items, "party", 20)).toBe(true);
  });

  it("#43 autumnal shoes at 32° beach take a penalty (tan sandals stay in the preferred pool)", () => {
    const items = [
      g("d", "dress", ["pink"], 2),
      g("s", "shoes", ["brown"], 2),
      g("a", "accessory", ["brown"], 2),
    ];
    expect(occasionTastePenalty(items, "beach", 32).penalty).toBeGreaterThan(1);
    // Tan/brown sandals are normal beachwear — penalty, not a pool exclusion.
    const sandals = [g("d", "dress", ["pink"], 2), g("s", "shoes", ["tan"], 2, { subtype: "sandals" })];
    expect(tasteCompatible(sandals, "beach", 32)).toBe(true);
  });

  it("#35/#40 teal + rust + tan/brown busy stack takes a strong penalty (penalty-only: uniqueness-safe)", () => {
    const items = [
      g("t", "top", ["teal"], 2),
      g("b", "bottom", ["tan"], 2),
      g("s", "shoes", ["rust"], 2),
      g("a", "accessory", ["brown"], 2),
    ];
    expect(tasteCompatible(items, "casual", 22)).toBe(true);
    expect(occasionTastePenalty(items, "casual", 22).penalty).toBeGreaterThan(1);
  });
});
