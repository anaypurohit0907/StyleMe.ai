import { describe, expect, it } from "vitest";
import type { Garment } from "@styleme/schema";
import { occasionTastePenalty, tasteCompatible } from "../src/rules";
import { recommend } from "../src";
import { emptyPreference } from "@styleme/schema";

function g(id: string, slot: Garment["attrs"]["slot"], formality: number, subtype?: string): Garment {
  return {
    id,
    attrs: {
      slot,
      colors: ["black"],
      pattern: "solid",
      fit: "regular",
      formality: formality as Garment["attrs"]["formality"],
      season: "all",
      material: "medium",
      ...(subtype ? { subtype } : {}),
    },
    status: "available",
    photoRef: "",
    addedAt: 1,
    lastWornAt: null,
    corrections: [],
  };
}

describe("T-246 F-O6 sneakers under dressy body at office/errands", () => {
  it("rejects batch-05 #3 (office: f4 blouse + f3 trousers + f3 sneakers)", () => {
    const items = [
      g("t", "top", 4, "blouse"),
      g("b", "bottom", 3, "trousers"),
      g("s", "shoes", 3, "sneakers"),
      g("a", "accessory", 3, "belt"),
    ];
    expect(tasteCompatible(items, "office", 30)).toBe(false);
    expect(occasionTastePenalty(items, "office", 30).notes).toContain("sneakers drag a dressy body down");
  });

  it("rejects batch-05 #10 (errands: f4 velvet dress + f3 sneakers)", () => {
    const items = [g("d", "dress", 4, "dress"), g("s", "shoes", 3, "sneakers"), g("a", "accessory", 3, "belt")];
    expect(tasteCompatible(items, "errands", 20)).toBe(false);
    expect(occasionTastePenalty(items, "errands", 20).notes).toContain("sneakers drag a dressy body down");
  });

  it("rejects batch-05 #29 (office: f3 silk dress + f2 sneakers)", () => {
    const items = [g("d", "dress", 3, "dress"), g("s", "shoes", 2, "sneakers")];
    expect(tasteCompatible(items, "office", 30)).toBe(false);
  });

  it("allows casual-body sneakers at errands (#8/#9/#21/#35 class)", () => {
    const e8 = [g("t", "top", 3, "sweater"), g("b", "bottom", 3, "trousers"), g("s", "shoes", 3, "sneakers")];
    const e21 = [g("t", "top", 3, "sweater"), g("b", "bottom", 3, "skirt"), g("s", "shoes", 2, "sneakers")];
    const e35 = [g("t", "top", 2, "blouse"), g("b", "bottom", 2, "shorts"), g("s", "shoes", 2, "sneakers")];
    expect(tasteCompatible(e8, "errands", 20)).toBe(true);
    expect(tasteCompatible(e21, "errands", 20)).toBe(true);
    expect(tasteCompatible(e35, "errands", 20)).toBe(true);
  });

  it("keeps casual / casual-friday / gym / beach / travel sneakers allowed", () => {
    const dressySneaker = [g("d", "dress", 3, "dress"), g("s", "shoes", 2, "sneakers")];
    expect(tasteCompatible(dressySneaker, "casual", 20)).toBe(true);
    expect(tasteCompatible(dressySneaker, "casual-friday", 20)).toBe(true);
    const gym = [g("t", "top", 2, "t-shirt"), g("b", "bottom", 2, "leggings"), g("s", "shoes", 2, "sneakers")];
    expect(tasteCompatible(gym, "gym", 22)).toBe(true);
    const beach = [g("d", "dress", 2, "dress"), g("s", "shoes", 2, "sneakers")];
    expect(tasteCompatible(beach, "beach", 25)).toBe(true);
    const airport = [g("d", "dress", 4, "dress"), g("s", "shoes", 2, "sneakers")];
    expect(tasteCompatible(airport, "airport", 20)).toBe(true);
  });

  it("sparse fallback stays non-empty and is marked least-bad with the sneaker reason", () => {
    const items = [g("d", "dress", 4, "dress"), g("s", "shoes", 2, "sneakers")];
    const res = recommend({
      userId: "u1",
      wardrobe: items,
      context: {
        occasion: "office",
        mood: "none",
        weather: { tempC: 22, isRaining: false },
        now: Date.UTC(2026, 11, 22, 12, 0, 0),
      },
      prefs: emptyPreference(),
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    expect(occasionTastePenalty(items, "office", 22).notes).toContain("sneakers drag a dressy body down");
  });

  it("legacy subtype-less rows are not gated (no reliable sneaker subtype signal); heels allowed", () => {
    const legacy = [g("d", "dress", 4), g("s", "shoes", 2)];
    expect(tasteCompatible(legacy, "office", 22)).toBe(true);
    const heels = [g("d", "dress", 4), g("s", "shoes", 4, "heels")];
    expect(tasteCompatible(heels, "office", 22)).toBe(true);
  });
});
