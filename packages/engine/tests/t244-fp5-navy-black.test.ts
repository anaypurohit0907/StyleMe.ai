import { describe, expect, it } from "vitest";
import { emptyPreference, type Garment, type GarmentAttrs } from "@styleme/schema";
import { recommend, tasteCompatible } from "../src";

function g(
  id: string,
  slot: GarmentAttrs["slot"],
  colors: GarmentAttrs["colors"],
  formality: number,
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
    addedAt: Date.UTC(2026, 10, 1),
  };
}

const ctx = {
  occasion: "office" as const,
  mood: "none" as const,
  weather: { tempC: 2, isRaining: false },
  now: Date.UTC(2026, 11, 22, 12, 0, 0),
};

describe("T-229 F-P5 — navy+black dark-core gate", () => {
  const navyBlazer = g("bl", "outerwear", ["navy"], 4, { subtype: "blazer", fabric: { class: "wool", confidence: 0.9 } });
  const blackDress = g("dr", "dress", ["black"], 4, { subtype: "dress", fabric: { class: "velvet", confidence: 0.9 } });
  const brownBelt = g("bt", "accessory", ["brown"], 3, { subtype: "belt" });

  it("rejects navy blazer + black dress + brown belt (no light contrast) from the preferred pool", () => {
    expect(tasteCompatible([navyBlazer, blackDress, brownBelt], "office", 2)).toBe(false);
  });

  it("allows the same core when a white/cream light contrast piece breaks it up", () => {
    const creamSweater = g("sw", "top", ["cream"], 3, { subtype: "sweater", fabric: { class: "wool", confidence: 0.9 } });
    const blackTrousers = g("tr", "bottom", ["black"], 4, { subtype: "trousers", fabric: { class: "wool", confidence: 0.9 } });
    const blackHeels = g("hl", "shoes", ["black"], 4, { subtype: "heels" });
    expect(tasteCompatible([creamSweater, blackTrousers, blackHeels, navyBlazer, brownBelt], "office", 2)).toBe(true);
  });

  it("allows a lone black accessory/shoes with navy (no black core)", () => {
    const navyTop = g("nt", "top", ["navy"], 3, { subtype: "blouse" });
    const greyTrousers = g("gt", "bottom", ["grey"], 3, { subtype: "trousers" });
    const blackHeels = g("hl", "shoes", ["black"], 4, { subtype: "heels" });
    expect(tasteCompatible([navyTop, greyTrousers, blackHeels, brownBelt], "office", 10)).toBe(true);
  });

  it("sparse fallback stays non-empty and is marked least-bad with the mismatch reason", () => {
    const blackHeels = g("hl", "shoes", ["black"], 4, { subtype: "heels" });
    const res = recommend({ userId: "u1", wardrobe: [navyBlazer, blackDress, blackHeels, brownBelt], context: ctx, prefs: emptyPreference() });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.outfits[0]!.garmentIds.sort()).toEqual(["bl", "bt", "dr", "hl"]);
    expect(res.meta.leastBadFallback).toBe(true);
    const text = res.outfits[0]!.reasons.map((r) => r.text).join(" ");
    expect(text).toContain("navy and black");
  });
});
