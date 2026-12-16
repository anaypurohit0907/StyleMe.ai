import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { generateCandidates, recommend } from "../src";
import { formalityRule, occasionCompatible, shoeBottomCompatible } from "../src/rules";
import { makeContext } from "./helpers";

const prefs = emptyPreference();
const NOW = Date.UTC(2026, 11, 16);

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

function rec(wardrobe: Garment[], occasion: Occasion = "casual", tempC = 18) {
  return recommend({
    userId: "teardown",
    wardrobe,
    context: makeContext({ occasion, tempC, now: NOW }),
    prefs,
  });
}

describe("T-078 teardown fixes", () => {
  it("F3: candidate sampling spans the whole wardrobe, not the first N items", () => {
    const tops = Array.from({ length: 20 }, (_, i) => item(`t${i}`, "top", { subtype: "t-shirt" }));
    const bottoms = Array.from({ length: 20 }, (_, i) => item(`b${i}`, "bottom", { subtype: "jeans" }));
    const shoes = Array.from({ length: 4 }, (_, i) => item(`s${i}`, "shoes", { subtype: "sneakers" }));
    const gen = generateCandidates([...tops, ...bottoms, ...shoes], { tempC: 18, isRaining: false });
    expect(gen.candidates.length).toBeLessThanOrEqual(400);
    const topIds = new Set(gen.candidates.flatMap((c) => c.garmentIds.filter((id) => id.startsWith("t"))));
    const bottomIds = new Set(
      gen.candidates.flatMap((c) => c.garmentIds.filter((id) => id.startsWith("b"))),
    );
    // Later items (index >= 12) must be represented — previously sliced away.
    expect([...topIds].some((id) => Number(id.slice(1)) >= 12)).toBe(true);
    expect([...bottomIds].some((id) => Number(id.slice(1)) >= 12)).toBe(true);
  });

  it("F4: smart shoes never at gym/beach", () => {
    const heels = item("heels", "shoes", { subtype: "heels", formality: 4 });
    const tee = item("tee", "top", { subtype: "t-shirt", formality: 1 });
    const shorts = item("shorts", "bottom", { subtype: "shorts", formality: 1 });
    expect(occasionCompatible([tee, shorts, heels], "gym")).toBe(false);
    expect(occasionCompatible([tee, shorts, heels], "beach")).toBe(false);

    const sneakers = item("sneakers", "shoes", { subtype: "sneakers", formality: 2 });
    expect(shoeBottomCompatible([sneakers, item("jeans", "bottom", { formality: 2 })])).toBe(true);
  });

  it("F7: an off-band accessory does not earn the deliberate-twist bonus", () => {
    const items = [
      item("top", "top", { formality: 2 }),
      item("bottom", "bottom", { formality: 2 }),
      item("shoes", "shoes", { formality: 2 }),
      item("watch", "accessory", { formality: 4 }),
    ];
    const rc = {
      context: makeContext({ occasion: "casual", now: NOW }),
      prefs,
      wardrobeHasNeutral: true,
    };
    const res = formalityRule(items, rc);
    expect(res.text).not.toContain("deliberate twist");
  });
});
