import { describe, expect, it } from "vitest";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { occasionTastePenalty, tasteCompatible } from "../src/rules";

/**
 * T-302 — batch-06 Anay verdict F-Q3/F-Q4:
 *  - F-Q3 velvet at work/interview (verdict rows 5/57/59/60): velvet body
 *    demoted below office-family contexts regardless of temperature;
 *    date-night/party keep velvet.
 *  - F-Q4 boots at wedding (verdict row 10): no boots at a wedding;
 *    heels/sandals/flats preferred; boots stay allowed elsewhere.
 */

function item(id: string, over: Partial<GarmentAttrs>): Garment {
  return {
    id,
    attrs: {
      slot: "top",
      colors: ["black"],
      pattern: "solid",
      fit: "regular",
      formality: 2,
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

const VELVET = { fabric: { class: "velvet" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };

const blackVelvetDress = item("d", {
  slot: "dress",
  colors: ["black"],
  formality: 4,
  fit: "tailored",
  subtype: "dress",
  ...VELVET,
});
const redSkinTightVelvetTop = item("t", {
  slot: "top",
  colors: ["red"],
  formality: 3,
  fit: "skin-tight",
  subtype: "sweater",
  ...VELVET,
});
const blackTrousers = item("b", {
  slot: "bottom",
  colors: ["black"],
  formality: 4,
  fit: "tailored",
  subtype: "trousers",
  ...VELVET,
});
const blackHeels = item("h", { slot: "shoes", colors: ["black"], formality: 4, subtype: "heels" });
const blackBoots = item("s", {
  slot: "shoes",
  colors: ["black"],
  formality: 4,
  subtype: "boot",
  ...LEATHER,
});
const tanSandals = item("s2", {
  slot: "shoes",
  colors: ["tan"],
  formality: 3,
  subtype: "sandals",
  ...LEATHER,
});
const blackBag = item("a", {
  slot: "accessory",
  colors: ["black"],
  formality: 3,
  subtype: "bag",
  ...LEATHER,
});
const woolBlazer = item("o", {
  slot: "outerwear",
  colors: ["black"],
  formality: 4,
  fit: "tailored",
  subtype: "blazer",
  fabric: { class: "wool" as const, confidence: 0.9 },
});

describe("T-302 F-Q3 velvet at work/interview", () => {
  it("velvet dress at work 24° (rows 5/59) is gated to least-bad with a note", () => {
    const outfit = [blackVelvetDress, blackHeels, blackBag];
    expect(tasteCompatible(outfit, "work", 24)).toBe(false);
    expect(tasteCompatible(outfit, "interview", 4)).toBe(false);
    const pen = occasionTastePenalty(outfit, "work", 24);
    expect(pen.penalty).toBeGreaterThanOrEqual(1.2);
    expect(pen.notes.join(" ")).toContain("velvet reads too dressy for the office");
  });

  it("skin-tight velvet at interview/work (rows 57/60) stays gated (T-300 + T-302)", () => {
    const outfit = [redSkinTightVelvetTop, blackTrousers, blackHeels, woolBlazer, blackBag];
    expect(tasteCompatible(outfit, "interview", 4)).toBe(false);
    expect(tasteCompatible(outfit, "work", 24)).toBe(false);
    const pen = occasionTastePenalty(outfit, "work", 24);
    expect(pen.notes.join(" ")).toContain("skin-tight pieces read too bold for the office");
    expect(pen.notes.join(" ")).toContain("velvet reads too dressy for the office");
  });

  it("velvet interview dress with blazer (row 56) also demoted; date-night/party keep velvet", () => {
    const interview = [blackVelvetDress, blackHeels, woolBlazer, blackBag];
    expect(tasteCompatible(interview, "interview", 4)).toBe(false);
    expect(tasteCompatible([blackVelvetDress, blackHeels, blackBag], "date-night", 20)).toBe(true);
    expect(tasteCompatible([blackVelvetDress, blackHeels, blackBag], "party", 22)).toBe(true);
  });

  it("non-velvet office look stays clean", () => {
    const cottonShirt = item("t", {
      slot: "top",
      colors: ["white"],
      formality: 3,
      subtype: "button-down shirt",
      fabric: { class: "cotton" as const, confidence: 0.9 },
    });
    const woolTrousers = item("b", {
      slot: "bottom",
      colors: ["navy"],
      formality: 3,
      subtype: "trousers",
      fabric: { class: "wool" as const, confidence: 0.9 },
    });
    const flats = item("s", { slot: "shoes", colors: ["black"], formality: 3, subtype: "flats" });
    expect(tasteCompatible([cottonShirt, woolTrousers, flats, blackBag], "work", 24)).toBe(true);
  });
});

describe("T-302 F-Q4 no boots at a wedding", () => {
  it("velvet dress + leather boots at 22° wedding (row 10) is gated with a note", () => {
    const outfit = [blackVelvetDress, blackBoots, blackBag];
    expect(tasteCompatible(outfit, "wedding", 22)).toBe(false);
    const pen = occasionTastePenalty(outfit, "wedding", 22);
    expect(pen.penalty).toBeGreaterThanOrEqual(1.4);
    expect(pen.notes.join(" ")).toContain("boots don't belong at a wedding");
  });

  it("heels/sandals at a wedding stay clean; boots at date-night/concert/funeral stay allowed", () => {
    expect(tasteCompatible([blackVelvetDress, blackHeels, blackBag], "wedding", 22)).toBe(true);
    expect(tasteCompatible([blackVelvetDress, tanSandals, blackBag], "wedding", 22)).toBe(true);
    expect(tasteCompatible([blackVelvetDress, blackBoots, blackBag], "date-night", 20)).toBe(true);
    expect(tasteCompatible([blackVelvetDress, blackBoots, blackBag], "concert", 18)).toBe(true);
    const blackWoolCoat = item("o", {
      slot: "outerwear",
      colors: ["black"],
      formality: 4,
      subtype: "coat",
      fabric: { class: "wool" as const, confidence: 0.9 },
    });
    const funeral = item("f", {
      slot: "dress",
      colors: ["black"],
      formality: 4,
      fit: "tailored",
      subtype: "dress",
      fabric: { class: "wool" as const, confidence: 0.9 },
    });
    expect(tasteCompatible([funeral, blackBoots, blackWoolCoat], "funeral", 12)).toBe(true);
  });
});
