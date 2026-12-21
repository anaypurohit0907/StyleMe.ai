import { describe, expect, it } from "vitest";
import {
  OCCASION_FAMILY,
  OCCASION_KEYS,
  OccasionSchema,
  emptyPreference,
  occasionFamily,
  type Garment,
  type GarmentAttrs,
  type Occasion,
  type Slot,
} from "@styleme/schema";
import { recommend } from "../src";
import {
  OCCASION_BANDS,
  formalityRule,
  hardOccasionBan,
  occasionCompatible,
  occasionTastePenalty,
  tasteCompatible,
} from "../src/rules";
import { colorHarmony } from "../src/color";
import { makeContext, makeWardrobe } from "./helpers";

const prefs = emptyPreference();
const NOW = Date.UTC(2026, 11, 21);

function item(id: string, slot: Slot, over: Partial<GarmentAttrs> = {}): Garment {
  return {
    id,
    attrs: {
      slot,
      colors: ["black"],
      pattern: "solid",
      fit: "regular",
      formality: 2,
      season: "all",
      material: "medium",
      ...over,
    },
    status: "available",
    photoRef: `local://${id}`,
    addedAt: Date.UTC(2026, 10, 1),
    lastWornAt: null,
    corrections: [],
  };
}

const street = [
  item("tee", "top", { formality: 1, subtype: "t-shirt" }),
  item("shorts", "bottom", { formality: 1, subtype: "shorts" }),
  item("sneakers", "shoes", { formality: 1, subtype: "sneakers" }),
];
const formal = [
  item("dress", "dress", { formality: 4 }),
  item("heels", "shoes", { formality: 4, subtype: "heels" }),
];
const smart = [
  item("shirt", "top", { formality: 3, subtype: "button-down shirt" }),
  item("trousers", "bottom", { formality: 4, subtype: "trousers" }),
  item("loafers", "shoes", { formality: 3, subtype: "dress shoes" }),
];

describe("T-167 fine-grained occasion taxonomy", () => {
  it("exposes 20+ occasions, all schema-valid, family-mapped, and banded", () => {
    expect(OCCASION_KEYS.length).toBeGreaterThanOrEqual(20);
    for (const o of OCCASION_KEYS) {
      expect(OccasionSchema.parse(o)).toBe(o);
      expect(OCCASION_FAMILY[o]).toBeDefined();
      expect(OCCASION_BANDS[o]).toEqual(OCCASION_BANDS[occasionFamily(o)]);
      expect(OCCASION_BANDS[o].min).toBeLessThanOrEqual(OCCASION_BANDS[o].center);
      expect(OCCASION_BANDS[o].max).toBeGreaterThanOrEqual(OCCASION_BANDS[o].center);
    }
    // Original seven keep their identity family.
    for (const o of ["office", "date", "party", "beach", "errands", "gym", "casual"] as const) {
      expect(occasionFamily(o)).toBe(o);
    }
  });

  it("new work occasions inherit office formality + taste behavior", () => {
    for (const o of ["work", "interview", "presentation", "client-meeting"] as const) {
      expect(occasionCompatible(formal, o)).toBe(true);
      expect(occasionCompatible(street, o)).toBe(false);
      expect(tasteCompatible(smart, o)).toBe(true);
      expect(tasteCompatible(street, o)).toBe(false);
      expect(occasionTastePenalty(street, o).penalty).toBeGreaterThan(0);
    }
    // Work from home / casual Friday live in the casual family.
    expect(tasteCompatible(formal, "work-from-home")).toBe(false);
    expect(tasteCompatible(formal, "casual-friday")).toBe(false);
    expect(occasionTastePenalty(formal, "work-from-home").penalty).toBeGreaterThan(0);
  });

  it("wedding/party inherit the party floor; yoga/run/hiking inherit gym bans; pool inherits beach bans", () => {
    for (const o of ["party", "wedding", "club", "night-out", "photoshoot"] as const) {
      expect(occasionCompatible(street, o)).toBe(false);
      expect(occasionCompatible(formal, o)).toBe(true);
    }
    for (const o of ["gym", "yoga", "run", "hiking"] as const) {
      expect(hardOccasionBan(formal, o)).toBe(true);
      expect(occasionCompatible(formal, o)).toBe(false);
    }
    for (const o of ["beach", "pool"] as const) {
      expect(hardOccasionBan(formal, o)).toBe(true);
      const f2dress = [item("d", "dress", { formality: 2 }), item("s", "shoes", { formality: 1, subtype: "sandals" })];
      expect(hardOccasionBan(f2dress, o)).toBe(false);
    }
  });

  it("color rules generalize the party family (wedding == party, office differs)", () => {
    const pair = ["pink", "green"] as const;
    const slots = { pink: 1, green: 1 };
    const party = colorHarmony([...pair], slots, [], true, "party");
    const wedding = colorHarmony([...pair], slots, [], true, "wedding");
    const office = colorHarmony([...pair], slots, [], true, "office");
    expect(wedding.score).toBe(party.score);
    expect(office.score).toBeLessThan(wedding.score);
  });

  it("humanizes hyphenated occasion keys in rule reasons", () => {
    const rc = {
      context: makeContext({ occasion: "work-from-home" as Occasion }),
      prefs,
      wardrobeHasNeutral: true,
    };
    const scored = formalityRule(
      [
        item("top", "top", { formality: 2 }),
        item("bottom", "bottom", { formality: 2 }),
        item("shoes", "shoes", { formality: 2 }),
      ],
      rc,
    );
    expect(scored.text).toContain("work from home");
    expect(scored.text).not.toContain("work-from-home");
  });

  it("recommends outfits for every fine-grained occasion without throwing", () => {
    const wardrobe = makeWardrobe({
      seed: 7,
      slotPlan: { top: 4, bottom: 4, dress: 2, shoes: 3, outerwear: 2, accessory: 2 },
    });
    for (const occasion of OCCASION_KEYS) {
      const res = recommend({
        userId: "t167",
        wardrobe,
        context: makeContext({ occasion, tempC: 18, now: NOW }),
        prefs,
      });
      expect(res.outfits.length, `occasion ${occasion}`).toBeGreaterThan(0);
    }
  });
});
