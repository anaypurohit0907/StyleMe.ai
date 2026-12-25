import { describe, expect, it } from "vitest";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { accessoryOccasionAllowed, occasionTastePenalty, tasteCompatible } from "../src/rules";

/**
 * T-331 — Anay F-U1 (batch-09): work-from-home aliases the stay-home
 * occasion behavior. 9 of 19 batch-09 downs were one bug: WFH mapped to
 * the casual family but missed every exact-match stay-home site, so hats
 * and velvet/heels stayed clean at home office. The alias set is
 * {stay-home, sick-day, work-from-home}: accessory filter, overdressed
 * clean-pool gate, and loungewear-first least-bad ranking.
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
const blackHeels = item("s4", { slot: "shoes", colors: ["black"], formality: 4, subtype: "heels" });
const velvetDress = item("d", {
  slot: "dress",
  colors: ["red"],
  formality: 4,
  fit: "slim",
  subtype: "dress",
  fabric: { class: "velvet" as const, confidence: 0.9 },
});
const cottonHat = item("a", {
  slot: "accessory",
  colors: ["black"],
  formality: 2,
  subtype: "hat",
  fabric: { class: "cotton" as const, confidence: 0.9 },
});
const whiteTee = item("t2", {
  slot: "top",
  colors: ["white"],
  formality: 2,
  fit: "relaxed",
  subtype: "t-shirt",
  fabric: { class: "cotton" as const, confidence: 0.9 },
});
const joggers = item("b2", {
  slot: "bottom",
  colors: ["black"],
  formality: 2,
  fit: "relaxed",
  subtype: "joggers",
  fabric: { class: "cotton" as const, confidence: 0.9 },
});
const canvasSneakers = item("s2", {
  slot: "shoes",
  colors: ["white"],
  formality: 2,
  subtype: "sneakers",
  fabric: { class: "canvas" as const, confidence: 0.9 },
});
const silkBlouse = item("t3", {
  slot: "top",
  colors: ["navy"],
  formality: 3,
  subtype: "blouse",
  fabric: { class: "silk" as const, confidence: 0.9 },
});

describe("T-331 F-U1 work-from-home aliases stay-home", () => {
  it("heels at WFH 21° route to least-bad with the WFH note (batch-09 rows 5/6/62)", () => {
    const outfit = [silkBlouse, greyWoolTrousers, blackHeels];
    expect(tasteCompatible(outfit, "work-from-home", 21)).toBe(false);
    const pen = occasionTastePenalty(outfit, "work-from-home", 21);
    expect(pen.notes.join(" ")).toContain("too dressed up for working from home");
    expect(pen.notes.join(" ")).not.toContain("too dressed up for staying in");
  });

  it("velvet dress at WFH fails clean pool (Marlow's skin-tight velvet at WFH)", () => {
    expect(tasteCompatible([velvetDress, blackHeels], "work-from-home", 21)).toBe(false);
    expect(
      occasionTastePenalty([velvetDress, blackHeels], "work-from-home", 21).notes.join(" "),
    ).toContain("too dressed up for working from home");
  });

  it("accessories are filtered at WFH exactly like stay-home (row 62 hat)", () => {
    expect(accessoryOccasionAllowed(cottonHat, "work-from-home")).toBe(false);
    expect(accessoryOccasionAllowed(cottonHat, "stay-home")).toBe(false);
    expect(accessoryOccasionAllowed(cottonHat, "sick-day")).toBe(false);
    expect(accessoryOccasionAllowed(cottonHat, "errands")).toBe(true);
  });

  it("relaxed WFH outfit stays clean; cotton blouse + trousers + loafers stays clean (video-call ok)", () => {
    expect(tasteCompatible([whiteTee, joggers, canvasSneakers], "work-from-home", 21)).toBe(true);
    const cottonBlouse = item("t4", {
      slot: "top",
      colors: ["navy"],
      formality: 3,
      subtype: "blouse",
      fabric: { class: "cotton" as const, confidence: 0.9 },
    });
    const loafers = item("s3", { slot: "shoes", colors: ["black"], formality: 3, subtype: "loafers" });
    expect(tasteCompatible([cottonBlouse, greyWoolTrousers, loafers], "work-from-home", 21)).toBe(true);
  });

  it("silk (dressy) body at WFH routes least-bad — full stay-home alias, no WFH exception", () => {
    const loafers = item("s3", { slot: "shoes", colors: ["black"], formality: 3, subtype: "loafers" });
    expect(tasteCompatible([silkBlouse, greyWoolTrousers, loafers], "work-from-home", 21)).toBe(false);
  });

  it("stay-home and sick-day notes unchanged by the alias (regression guard)", () => {
    const stayHome = occasionTastePenalty([velvetDress, blackHeels], "stay-home", 21);
    expect(stayHome.notes.join(" ")).toContain("too dressed up for staying in");
    const sickDay = occasionTastePenalty([velvetDress, blackHeels], "sick-day", 21);
    expect(sickDay.notes.join(" ")).toContain("too dressed up for staying in");
    expect(tasteCompatible([creamSweater, greyWoolTrousers, canvasSneakers], "stay-home", 21)).toBe(true);
  });
});
