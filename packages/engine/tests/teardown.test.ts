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

describe("T-083: sneakers × formal bottom (F4 remainder)", () => {
  const office = {
    context: makeContext({ occasion: "office", now: NOW }),
    prefs,
    wardrobeHasNeutral: true,
  };
  const casual = {
    context: makeContext({ occasion: "casual", now: NOW }),
    prefs,
    wardrobeHasNeutral: true,
  };

  it("chasm pair at office is penalized and reads as a mismatch, not a twist", () => {
    const sneakers = item("sneakers", "shoes", { formality: 1 });
    const trousers = item("trousers", "bottom", { formality: 4 });
    const shirt = item("shirt", "top", { formality: 3 });
    const res = formalityRule([sneakers, trousers, shirt], office);
    expect(res.text).toContain("read as a mismatch");
    expect(res.text).not.toContain("deliberate twist");
  });

  it("chasm never wins the twist bonus even when dev2===1 would grant it", () => {
    // office center 3.0 (band) — sneakers at dev 2, bottom at dev 1 →
    // exactly one dev2 core piece: the old twist branch returned first.
    const sneakers = item("sneakers", "shoes", { formality: 1 });
    const trousers = item("trousers", "bottom", { formality: 4 });
    const shirt = item("shirt", "top", { formality: 3 });
    const rc = {
      context: makeContext({ occasion: "office", now: NOW }),
      prefs: { ...prefs, formalityCenter: 3 },
      wardrobeHasNeutral: true,
    };
    const res = formalityRule([sneakers, trousers, shirt], rc);
    expect(res.text).not.toContain("deliberate twist");
    expect(res.text).toContain("read as a mismatch");
  });

  it("the same outfit with oxfords scores higher — alternatives reorder", () => {
    const oxfords = item("oxfords", "shoes", { formality: 4 });
    const trousers = item("trousers", "bottom", { formality: 4 });
    const shirt = item("shirt", "top", { formality: 3 });
    const clean = formalityRule([oxfords, trousers, shirt], office);
    const sneakers = item("sneakers", "shoes", { formality: 1 });
    const penalized = formalityRule([sneakers, trousers, shirt], office);
    expect(clean.score).toBeGreaterThan(penalized.score);
  });

  it("office-only scope: the chasm pair at casual keeps the deliberate reading", () => {
    const sneakers = item("sneakers", "shoes", { formality: 1 });
    const trousers = item("trousers", "bottom", { formality: 4 });
    const shirt = item("shirt", "top", { formality: 3 });
    const res = formalityRule([sneakers, trousers, shirt], casual);
    expect(res.text).not.toContain("mismatch");
  });

  it("boundary: shoes 2 × bottom 4 is a chasm of 2 — no penalty", () => {
    const shoes = item("shoes", "shoes", { formality: 2 });
    const trousers = item("trousers", "bottom", { formality: 4 });
    const shirt = item("shirt", "top", { formality: 3 });
    const res = formalityRule([shoes, trousers, shirt], office);
    expect(res.text).not.toContain("mismatch");
  });

  it("sparse wardrobe keeps the look: chasm outfit still recommended when it is all there is", () => {
    const sneakers = item("sneakers", "shoes", { formality: 1 });
    const trousers = item("trousers", "bottom", { formality: 4 });
    const shirt = item("shirt", "top", { formality: 3 });
    const out = rec([sneakers, trousers, shirt], "office");
    expect(out.outfits.length).toBeGreaterThan(0); // soft penalty, no hard gate
  });
});
