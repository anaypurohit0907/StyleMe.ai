import { describe, expect, it } from "vitest";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { occasionTastePenalty, tasteCompatible } from "../src/rules";

/**
 * T-318 — Anay F-S3 (batch-06 regen row 54): stay-home footwear ceiling.
 * Boots are outdoor footwear — fail preferred pool at any formality and rank
 * down with an honest note; heels keep existing note; sneakers/sandals stay
 * clean. Shape: cream knit sweater relaxed + grey wool trousers + black
 * leather boots f3 at stay-home 21°.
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

const KNIT = { fabric: { class: "knit" as const, confidence: 0.9 } };
const WOOL = { fabric: { class: "wool" as const, confidence: 0.9 } };
const LEATHER = { fabric: { class: "leather" as const, confidence: 0.9 } };

const creamSweater = item("t", {
  slot: "top",
  colors: ["cream"],
  formality: 3,
  fit: "relaxed",
  subtype: "sweater",
  ...KNIT,
});
const greyWoolTrousers = item("b", {
  slot: "bottom",
  colors: ["grey"],
  formality: 3,
  fit: "wide-leg",
  subtype: "trousers",
  ...WOOL,
});
const blackBootsF3 = item("s", {
  slot: "shoes",
  colors: ["black"],
  formality: 3,
  subtype: "boots",
  ...LEATHER,
});
const canvasSneakers = item("s2", {
  slot: "shoes",
  colors: ["white"],
  formality: 2,
  subtype: "sneakers",
  fabric: { class: "canvas" as const, confidence: 0.9 },
});
const tanSandals = item("s3", {
  slot: "shoes",
  colors: ["tan"],
  formality: 3,
  subtype: "sandals",
  ...LEATHER,
});
const blackHeels = item("s4", { slot: "shoes", colors: ["black"], formality: 4, subtype: "heels" });

describe("T-318 stay-home footwear ceiling", () => {
  it("row 54 shape: leather boots f3 at stay-home 21° route to least-bad with boots note", () => {
    const outfit = [creamSweater, greyWoolTrousers, blackBootsF3];
    expect(tasteCompatible(outfit, "stay-home", 21)).toBe(false);
    const pen = occasionTastePenalty(outfit, "stay-home", 21);
    expect(pen.penalty).toBeGreaterThanOrEqual(1.0);
    expect(pen.notes.join(" ")).toContain("boots aren't for staying in");
  });

  it("sneakers and sandals stay clean at stay-home; heels still fail with existing note", () => {
    expect(tasteCompatible([creamSweater, greyWoolTrousers, canvasSneakers], "stay-home", 21)).toBe(true);
    expect(tasteCompatible([creamSweater, greyWoolTrousers, tanSandals], "stay-home", 21)).toBe(true);
    const heels = [creamSweater, greyWoolTrousers, blackHeels];
    expect(tasteCompatible(heels, "stay-home", 21)).toBe(false);
    expect(occasionTastePenalty(heels, "stay-home", 21).notes.join(" ")).toContain("too dressed up for staying in");
  });

  it("boots f4 still fail and name boots (single boot note, not doubled)", () => {
    const bootsF4 = item("s5", {
      slot: "shoes",
      colors: ["black"],
      formality: 4,
      subtype: "boot",
      ...LEATHER,
    });
    const outfit = [creamSweater, greyWoolTrousers, bootsF4];
    expect(tasteCompatible(outfit, "stay-home", 21)).toBe(false);
    const pen = occasionTastePenalty(outfit, "stay-home", 21);
    expect(pen.notes.join(" ")).toContain("boots aren't for staying in");
    expect(pen.notes.join(" ")).not.toContain("too dressed up for staying in");
  });

  it("boots at non-stay-home contexts are unaffected (date-night clean)", () => {
    const dateTop = item("t2", { slot: "top", colors: ["black"], formality: 3, subtype: "sweater" });
    const dateBottom = item("b2", { slot: "bottom", colors: ["black"], formality: 3, subtype: "jeans" });
    expect(tasteCompatible([dateTop, dateBottom, blackBootsF3], "date-night", 20)).toBe(true);
  });
});
