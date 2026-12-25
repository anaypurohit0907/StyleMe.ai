import { describe, expect, it } from "vitest";
import type { Garment } from "@styleme/schema";
import { tasteCompatible } from "../src/rules";

/**
 * T-229 F-P3 + F-P7 — the batch-05 findings that routed through my sub-wave:
 * F-P3: typed non-athletic top/bottom at gym = strict fail (least-bad discloses);
 * F-P7: ≤4° without outerwear = strict fail (the wardrobe gap is honest).
 */

const base = {
  status: "available" as const,
  photoRef: "local://x",
  addedAt: 0,
  lastWornAt: null,
  corrections: [],
};

function garment(over: Partial<Garment["attrs"]>): Garment {
  return {
    ...base,
    id: "g",
    attrs: {
      slot: "top",
      colors: ["black"],
      pattern: "solid",
      fit: "regular",
      formality: 2,
      season: "all",
      material: "medium",
      ...over,
    },
  } as Garment;
}

describe("T-229 F-P3 — gym athletic-subtype strict gate", () => {
  it("jeans at gym fail strict (batch-05 #21 class)", () => {
    const items = [
      garment({ slot: "top", subtype: "t-shirt" }),
      garment({ slot: "bottom", subtype: "jeans" }),
      garment({ slot: "shoes", subtype: "sneakers" }),
    ];
    expect(tasteCompatible(items, "gym", 20)).toBe(false);
  });

  it("linen blouse at gym fails strict (batch-05 #33 class)", () => {
    const items = [
      garment({ slot: "top", subtype: "blouse" }),
      garment({ slot: "bottom", subtype: "shorts" }),
      garment({ slot: "shoes", subtype: "sneakers" }),
    ];
    expect(tasteCompatible(items, "gym", 30)).toBe(false);
  });

  it("all-athletic gym outfit passes strict", () => {
    const items = [
      garment({ slot: "top", subtype: "t-shirt" }),
      garment({ slot: "bottom", subtype: "joggers" }),
      garment({ slot: "shoes", subtype: "sneakers" }),
    ];
    expect(tasteCompatible(items, "gym", 20)).toBe(true);
  });

  it("leggings (corrected athleisure) pass the gym set", () => {
    const items = [
      garment({ slot: "top", subtype: "t-shirt" }),
      garment({ slot: "bottom", subtype: "leggings" }),
      garment({ slot: "shoes", subtype: "sneakers" }),
    ];
    expect(tasteCompatible(items, "gym", 20)).toBe(true);
  });

  it("subtype-less legacy pieces skip the athletic check", () => {
    const items = [
      garment({ slot: "top" }),
      garment({ slot: "bottom" }),
      garment({ slot: "shoes" }),
    ];
    expect(tasteCompatible(items, "gym", 20)).toBe(true);
  });

  it("casual jeans stay clean — the gate is gym-only", () => {
    const items = [
      garment({ slot: "top", subtype: "t-shirt" }),
      garment({ slot: "bottom", subtype: "jeans" }),
      garment({ slot: "shoes", subtype: "sneakers" }),
    ];
    expect(tasteCompatible(items, "casual", 20)).toBe(true);
  });
});

describe("T-229 F-P7 — cold-outerwear gap", () => {
  it("2° outfit without outerwear fails strict (batch-05 #60 class)", () => {
    const items = [
      garment({ slot: "top", subtype: "sweater" }),
      garment({ slot: "bottom", subtype: "trousers" }),
      garment({ slot: "shoes", subtype: "boots" }),
    ];
    expect(tasteCompatible(items, "casual", 2)).toBe(false);
  });

  it("2° outfit WITH outerwear passes strict", () => {
    const items = [
      garment({ slot: "top", subtype: "sweater" }),
      garment({ slot: "bottom", subtype: "trousers" }),
      garment({ slot: "shoes", subtype: "boots" }),
      garment({ slot: "outerwear", subtype: "coat" }),
    ];
    expect(tasteCompatible(items, "casual", 2)).toBe(true);
  });

  it("10° without outerwear stays clean — T-341 extended the dry gate to 5–9° only", () => {
    const items = [
      garment({ slot: "top", subtype: "sweater" }),
      garment({ slot: "bottom", subtype: "trousers" }),
      garment({ slot: "shoes", subtype: "boots" }),
    ];
    expect(tasteCompatible(items, "casual", 10)).toBe(true);
  });
});
