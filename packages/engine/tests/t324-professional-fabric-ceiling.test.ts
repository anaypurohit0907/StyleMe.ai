import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { occasionTastePenalty, tasteCompatible } from "../src/rules";
import { recommend } from "../src";

/**
 * T-324 — Anay F-T3 (batch-08 rows 43/46): professional-occasion fabric/shoe
 * ceiling for presentation/client-meeting. Beach-y body fabrics, denim
 * outerwear, canvas accessories, sandals/canvas shoes fail preferred; work/
 * interview unaffected.
 */

function item(id: string, over: Partial<GarmentAttrs>): Garment {
  return {
    id,
    attrs: {
      slot: "top",
      colors: ["black"],
      pattern: "solid",
      fit: "regular",
      formality: 3,
      season: "all",
      material: "medium",
      ...over,
    } as GarmentAttrs,
    status: "available",
    photoRef: "",
    addedAt: 0,
    lastWornAt: null,
    corrections: [],
  };
}

const fab = (cls: GarmentAttrs["fabric"] extends infer F ? NonNullable<F>["class"] : never) => ({
  fabric: { class: cls, confidence: 0.9 },
});

// Row 43 shape: presentation 22° teal chiffon relaxed dress + tan sandals + canvas bag.
const row43 = [
  item("t43", { slot: "dress", colors: ["teal"], formality: 3, subtype: "dress", fit: "relaxed", ...fab("chiffon") }),
  item("s43", { slot: "shoes", colors: ["tan"], formality: 2, subtype: "sandals", ...fab("leather") }),
  item("a43", { slot: "accessory", colors: ["tan"], formality: 2, subtype: "bag", ...fab("canvas") }),
];

// Row 46 shape: client-meeting 18° knit + linen trousers + canvas sneakers + denim jacket + canvas bag.
const row46 = [
  item("t46", { slot: "top", colors: ["cream"], formality: 3, subtype: "sweater", fit: "relaxed", ...fab("knit") }),
  item("b46", { slot: "bottom", colors: ["blue"], formality: 3, subtype: "trousers", fit: "wide-leg", ...fab("linen") }),
  item("s46", { slot: "shoes", colors: ["white"], formality: 2, subtype: "sneakers", ...fab("canvas") }),
  item("o46", { slot: "outerwear", colors: ["blue"], formality: 2, subtype: "jacket", fit: "relaxed", ...fab("denim") }),
  item("a46", { slot: "accessory", colors: ["tan"], formality: 2, subtype: "bag", ...fab("canvas") }),
];

// Workwear Capsule formal look: wool blazer/trousers, silk blouse, leather loafers/heels.
const formalPresentation = [
  item("ft", { slot: "top", colors: ["cream"], formality: 3, subtype: "sweater", fit: "slim", ...fab("knit") }),
  item("fb", { slot: "bottom", colors: ["navy"], formality: 4, subtype: "skirt", fit: "slim", ...fab("wool") }),
  item("fs", { slot: "shoes", colors: ["black"], formality: 4, subtype: "heels", ...fab("leather") }),
  item("fo", { slot: "outerwear", colors: ["navy"], formality: 4, subtype: "blazer", fit: "tailored", ...fab("wool") }),
  item("fa", { slot: "accessory", colors: ["brown"], formality: 3, subtype: "belt", ...fab("leather") }),
];

describe("T-324 professional-occasion fabric/shoe ceiling (F-T3)", () => {
  it("row 43 shape fails preferred at presentation and names the occasion in least-bad", () => {
    expect(tasteCompatible(row43, "presentation", 22)).toBe(false);
    const pen = occasionTastePenalty(row43, "presentation", 22, true);
    expect(pen.penalty).toBeGreaterThanOrEqual(1.8);
    expect(pen.notes.join(" ")).toContain("too casual for a presentation");
  });

  it("row 46 shape fails preferred at client-meeting and names the occasion in least-bad", () => {
    expect(tasteCompatible(row46, "client-meeting", 18)).toBe(false);
    const pen = occasionTastePenalty(row46, "client-meeting", 18, true);
    expect(pen.penalty).toBeGreaterThanOrEqual(1.8);
    expect(pen.notes.join(" ")).toContain("too casual for a client meeting");
  });

  it("formal blazer/trousers/loafers/heels stay clean at presentation and client-meeting", () => {
    expect(tasteCompatible(formalPresentation, "presentation", 22)).toBe(true);
    expect(tasteCompatible(formalPresentation, "client-meeting", 18)).toBe(true);
    expect(occasionTastePenalty(formalPresentation, "presentation", 22, true).penalty).toBe(0);
    expect(occasionTastePenalty(formalPresentation, "client-meeting", 18, true).penalty).toBe(0);
  });

  it("work/interview are unaffected — work 24° pink chiffon dress + heels stays clean (regen-v2 row 61)", () => {
    const workChiffon = [
      item("wt", { slot: "dress", colors: ["pink"], formality: 3, subtype: "dress", fit: "relaxed", ...fab("chiffon") }),
      item("ws", { slot: "shoes", colors: ["black"], formality: 4, subtype: "heels", ...fab("leather") }),
      item("wa", { slot: "accessory", colors: ["black"], formality: 3, subtype: "bag", ...fab("leather") }),
    ];
    expect(tasteCompatible(workChiffon, "work", 24)).toBe(true);
    expect(tasteCompatible(workChiffon, "interview", 24)).toBe(true);
    expect(occasionTastePenalty(workChiffon, "work", 24, true).penalty).toBe(0);
  });

  it("each beach-y trigger fails preferred at presentation: linen body, chiffon body, denim outerwear, canvas accessory, sandals, canvas shoes", () => {
    const base = [
      item("t", { slot: "top", colors: ["cream"], formality: 3, subtype: "sweater", ...fab("knit") }),
      item("b", { slot: "bottom", colors: ["black"], formality: 4, subtype: "trousers", ...fab("wool") }),
      item("s", { slot: "shoes", colors: ["black"], formality: 4, subtype: "loafers", ...fab("leather") }),
    ];
    expect(tasteCompatible([...base, item("x", { slot: "outerwear", colors: ["blue"], formality: 3, subtype: "jacket", ...fab("denim") })], "presentation", 22)).toBe(false);
    expect(tasteCompatible([...base, item("x", { slot: "accessory", colors: ["tan"], formality: 2, subtype: "bag", ...fab("canvas") })], "presentation", 22)).toBe(false);
    expect(tasteCompatible([item("t", { slot: "top", colors: ["cream"], formality: 3, subtype: "sweater", ...fab("knit") }), item("b", { slot: "bottom", colors: ["blue"], formality: 3, subtype: "trousers", ...fab("linen") }), item("s", { slot: "shoes", colors: ["black"], formality: 4, subtype: "loafers", ...fab("leather") })], "presentation", 22)).toBe(false);
    expect(tasteCompatible([...base.slice(0, 2), item("s", { slot: "shoes", colors: ["tan"], formality: 2, subtype: "sandals", ...fab("leather") })], "presentation", 22)).toBe(false);
    expect(tasteCompatible([...base.slice(0, 2), item("s", { slot: "shoes", colors: ["white"], formality: 2, subtype: "sneakers", ...fab("canvas") })], "presentation", 22)).toBe(false);
    expect(tasteCompatible(base, "presentation", 22)).toBe(true);
  });

  it("sparse row 43 wardrobe still returns a least-bad outfit with the presentation note", () => {
    const res = recommend({
      userId: "t324-sparse",
      wardrobe: row43,
      context: {
        occasion: "presentation",
        mood: "none",
        weather: { tempC: 22, isRaining: false },
        now: Date.UTC(2026, 11, 24),
      },
      prefs: emptyPreference(),
      topK: 3,
    });
    expect(res.outfits.length).toBeGreaterThan(0);
    expect(res.meta.leastBadFallback).toBe(true);
    expect(res.outfits[0]!.reasons.some((r) => /too casual for a presentation/i.test(r.text))).toBe(true);
  });
});
