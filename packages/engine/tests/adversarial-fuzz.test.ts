import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../src";
import { makeContext, makeWardrobe } from "./helpers";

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
      formality: 3,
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
    userId: "fuzz",
    wardrobe,
    context: makeContext({ occasion, tempC, now: NOW }),
    prefs,
  });
}

/** Structural invariants every emitted outfit must satisfy, always. */
function assertOutfitShape(wardrobe: Garment[], occasion: Occasion, tempC: number) {
  const res = rec(wardrobe, occasion, tempC);
  const byId = new Map(wardrobe.map((g) => [g.id, g]));
  for (const o of res.outfits) {
    const items = o.garmentIds.map((id) => {
      const g = byId.get(id);
      expect(g, `unknown garment ${id}`).toBeDefined();
      return g!;
    });
    const slots = items.map((g) => g.attrs.slot);
    // No duplicate ids or slots within one outfit.
    expect(new Set(o.garmentIds).size).toBe(o.garmentIds.length);
    expect(new Set(slots).size).toBe(slots.length);
    // Completeness: shoes always; either dress+shoes or top+bottom+shoes.
    expect(slots).toContain("shoes");
    const hasDress = slots.includes("dress");
    const hasTop = slots.includes("top");
    const hasBottom = slots.includes("bottom");
    expect(hasDress || (hasTop && hasBottom), `incomplete outfit ${slots.join("+")}`).toBe(true);
    if (hasDress) {
      // A dress outfit is a dress, not a dress layered over a top+bottom set.
      expect(hasTop || hasBottom).toBe(false);
    }
    // Only taxonomy slots, and everything must be wearable.
    for (const g of items) {
      expect(["top", "bottom", "dress", "shoes", "outerwear", "accessory"]).toContain(g.attrs.slot);
      expect(g.status).toBe("available");
    }
    // Every outfit carries its own score + reasons.
    expect(Number.isFinite(o.score)).toBe(true);
    expect(Array.isArray(o.reasons)).toBe(true);
  }
  return res;
}

describe("adversarial wardrobe fuzz (T-079)", () => {
  const degenerate: Array<[string, Garment[]]> = [
    ["empty wardrobe", []],
    ["only a top", [item("t", "top")]],
    ["only shoes", [item("s", "shoes")]],
    ["no shoes", [item("t", "top"), item("b", "bottom")]],
    [
      "mono-slot (six tops)",
      Array.from({ length: 6 }, (_, i) => item(`t${i}`, "top")),
    ],
    [
      "everything in the wash",
      [
        item("t", "top", { formality: 2 }),
        item("b", "bottom", { formality: 2 }),
        item("s", "shoes", { formality: 2 }),
      ].map((g) => ({ ...g, status: "in_wash" as const })),
    ],
    ["one complete outfit", [item("t", "top"), item("b", "bottom"), item("s", "shoes")]],
  ];

  for (const [name, wardrobe] of degenerate) {
    it(`stays sane for ${name}`, () => {
      assertOutfitShape(wardrobe, "casual", 18);
      assertOutfitShape(wardrobe, "office", 4);
      assertOutfitShape(wardrobe, "party", 30);
    });
  }

  it("keeps structural invariants across randomized wardrobes", () => {
    const occasions: Occasion[] = ["office", "date", "beach", "party", "errands", "gym", "casual"];
    for (let seed = 1; seed <= 40; seed++) {
      const wardrobe = makeWardrobe({
        seed,
        slotPlan: {
          top: 1 + (seed % 5),
          bottom: 1 + (seed % 4),
          dress: seed % 3,
          shoes: 1 + (seed % 3),
          outerwear: seed % 2,
          accessory: seed % 2,
        },
      });
      for (const occasion of occasions) {
        assertOutfitShape(wardrobe, occasion, 4 + ((seed * 7 + occasion.length) % 28));
      }
    }
  });

  it("never pairs gym shorts with dress shoes when sneakers exist", () => {
    const wardrobe = [
      item("tee", "top", { subtype: "t-shirt", formality: 1 }),
      item("shorts", "bottom", { subtype: "shorts", formality: 1 }),
      item("dress-shoes", "shoes", { subtype: "dress shoes", formality: 5 }),
      item("sneakers", "shoes", { subtype: "sneakers", formality: 1 }),
    ];
    for (const occasion of ["casual", "errands", "gym"] as Occasion[]) {
      const res = rec(wardrobe, occasion, 24);
      for (const o of res.outfits) {
        const hasShorts = o.garmentIds.includes("shorts");
        const hasDressShoes = o.garmentIds.includes("dress-shoes");
        expect(hasShorts && hasDressShoes, `${occasion}: ${o.garmentIds.join("+")}`).toBe(false);
      }
    }
  });

  it("never recommends a formal dress at gym or beach", () => {
    const wardrobe = [
      item("dress", "dress", { formality: 4, subtype: "shift dress" }),
      item("sneakers", "shoes", { formality: 2, subtype: "sneakers" }),
      item("sandals", "shoes", { formality: 1, subtype: "sandals" }),
      item("tee", "top", { formality: 1, subtype: "t-shirt" }),
      item("shorts", "bottom", { formality: 1, subtype: "shorts" }),
    ];
    for (const occasion of ["gym", "beach"] as Occasion[]) {
      const res = rec(wardrobe, occasion, 26);
      for (const o of res.outfits) {
        expect(o.garmentIds.includes("dress"), `${occasion}: ${o.garmentIds.join("+")}`).toBe(false);
      }
    }
  });

  it("falls back to a least-bad ranked look instead of an empty office screen (T-097 fix)", () => {
    const wardrobe = [
      item("tee", "top", { formality: 2, subtype: "t-shirt" }),
      item("jeans", "bottom", { formality: 2, subtype: "jeans" }),
      item("sneakers", "shoes", { formality: 2, subtype: "sneakers" }),
      item("blazer", "outerwear", { formality: 2, subtype: "bomber jacket" }),
    ];
    const res = rec(wardrobe, "office", 18);
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    // The mismatch is named honestly in the reasons, not hidden.
    expect(res.outfits[0]!.reasons.some((r) => /office/i.test(r.text))).toBe(true);
  });

  it("allows flats with shorts when the formality gap is small", () => {
    const wardrobe = [
      item("tee", "top", { subtype: "t-shirt", formality: 2 }),
      item("shorts", "bottom", { subtype: "shorts", formality: 2 }),
      item("flats", "shoes", { subtype: "flats", formality: 3 }),
      item("sneakers", "shoes", { subtype: "sneakers", formality: 1 }),
    ];
    const res = rec(wardrobe, "casual", 24);
    const hasFlatsShorts = res.outfits.some(
      (o) => o.garmentIds.includes("shorts") && o.garmentIds.includes("flats"),
    );
    expect(hasFlatsShorts).toBe(true);
  });

  it("never attaches an accessory whose formality is wildly off the body", () => {
    const wardrobe = [
      item("tee", "top", { formality: 1 }),
      item("shorts", "bottom", { formality: 1 }),
      item("sneakers", "shoes", { formality: 1 }),
      item("bowtie", "accessory", { subtype: "bow tie", formality: 5 }),
      item("cap", "accessory", { subtype: "cap", formality: 1 }),
    ];
    for (const occasion of ["casual", "gym", "errands"] as Occasion[]) {
      const res = rec(wardrobe, occasion, 24);
      for (const o of res.outfits) {
        if (o.garmentIds.includes("bowtie")) {
          expect(o.garmentIds.join("+"), `${occasion}: bow tie on gym clothes`).not.toContain("shorts");
        }
      }
    }
  });
});
