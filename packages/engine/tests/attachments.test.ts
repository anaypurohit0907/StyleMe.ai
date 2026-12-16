import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Occasion, Slot } from "@styleme/schema";
import { recommend } from "../src";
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
    userId: "attach",
    wardrobe,
    context: makeContext({ occasion, tempC, now: NOW }),
    prefs,
  });
}

describe("T-082 attachment selection (T-078 F5/F6)", () => {
  it("F5: a colored accessory attaches when it matches the outfit's chromatic color", () => {
    const wardrobe = [
      item("red-top", "top", { colors: ["red"] }),
      item("black-bottom", "bottom", { colors: ["black"] }),
      item("black-shoes", "shoes", { colors: ["black"], subtype: "sneakers", formality: 2 }),
      item("red-bag", "accessory", { colors: ["red"], formality: 2 }),
    ];
    const res = rec(wardrobe);
    expect(res.outfits[0]?.garmentIds).toContain("red-bag");
  });

  it("F5: a colored accessory does not attach to an all-neutral outfit", () => {
    const wardrobe = [
      item("black-top", "top", { colors: ["black"] }),
      item("black-bottom", "bottom", { colors: ["black"] }),
      item("black-shoes", "shoes", { colors: ["black"], subtype: "sneakers", formality: 2 }),
      item("red-bag", "accessory", { colors: ["red"], formality: 2 }),
    ];
    const res = rec(wardrobe);
    expect(res.outfits[0]?.garmentIds).not.toContain("red-bag");
  });

  it("F6: a clashing coat is skipped; a neutral coat still attaches", () => {
    const base = [
      item("red-top", "top", { colors: ["red"] }),
      item("black-bottom", "bottom", { colors: ["black"] }),
      item("black-shoes", "shoes", { colors: ["black"], subtype: "sneakers", formality: 2 }),
    ];
    const withGreen = rec(
      [...base, item("green-coat", "outerwear", { colors: ["green"], formality: 2 })],
      "casual",
      8,
    );
    expect(withGreen.outfits[0]?.garmentIds).not.toContain("green-coat");
    const withBlack = rec(
      [...base, item("black-coat", "outerwear", { colors: ["black"], formality: 2 })],
      "casual",
      8,
    );
    expect(withBlack.outfits[0]?.garmentIds).toContain("black-coat");
  });
});
