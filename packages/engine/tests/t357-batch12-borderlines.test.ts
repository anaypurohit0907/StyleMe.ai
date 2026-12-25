import { describe, expect, it } from "vitest";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { occasionTastePenalty, tasteCompatible } from "../src/rules";

/**
 * T-357 — batch-12 Anay verdict F-X2 borderlines:
 *  - #33 joggers at beach 30° fail clean
 *  - #63 black loafers + velvet dress at wedding 12° fail clean + note
 *  - #70/#95 sandals / chiffon at office 18° fail clean + office note
 *  - #88-90 boxy leather jacket at WFH 12° fail clean + note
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

const FAB = (cls: "velvet" | "silk" | "leather" | "chiffon" | "cotton" | "canvas" | "linen", confidence = 0.9) => ({
  fabric: { class: cls as never, confidence },
});

const greyJoggers = item("j", { slot: "bottom", colors: ["grey"], formality: 2, subtype: "joggers", ...FAB("cotton") });
const creamShorts = item("sh", { slot: "bottom", colors: ["cream"], formality: 2, subtype: "shorts", ...FAB("cotton") });
const whiteTee = item("t", { slot: "top", colors: ["white"], formality: 1, subtype: "tank top", ...FAB("cotton") });
const tanSandals = item("sa", { slot: "shoes", colors: ["tan"], formality: 2, subtype: "sandals", ...FAB("leather") });
const whiteSneakers = item("sn", { slot: "shoes", colors: ["white"], formality: 2, subtype: "sneakers", ...FAB("canvas") });

const velvetDress = item("vd", { slot: "dress", colors: ["black"], formality: 4, fit: "tailored", subtype: "dress", ...FAB("velvet") });
const blackLoafers = item("lo", { slot: "shoes", colors: ["black"], formality: 3, subtype: "loafers", ...FAB("leather") });
const blackHeels = item("he", { slot: "shoes", colors: ["black"], formality: 4, subtype: "heels" });
const blackBag = item("bg", { slot: "accessory", colors: ["black"], formality: 3, subtype: "bag", ...FAB("leather") });

const whiteBlouse = item("wb", { slot: "top", colors: ["white"], formality: 4, subtype: "blouse", ...FAB("cotton") });
const blackTrousers = item("bt", { slot: "bottom", colors: ["black"], formality: 4, subtype: "trousers", ...FAB("cotton") });
const chiffonDress = item("cd", { slot: "dress", colors: ["pink"], formality: 3, fit: "relaxed", subtype: "dress", ...FAB("chiffon") });
const leatherJacket = item("lj", { slot: "outerwear", colors: ["black"], formality: 3, fit: "boxy", subtype: "jacket", ...FAB("leather") });
const cottonJacket = item("cj", { slot: "outerwear", colors: ["black"], formality: 2, fit: "relaxed", subtype: "jacket", ...FAB("cotton") });
const creamSweater = item("sw", { slot: "top", colors: ["cream"], formality: 3, subtype: "sweater", ...FAB("cotton") });
const blueJeans = item("jn", { slot: "bottom", colors: ["blue"], formality: 2, subtype: "jeans", ...FAB("cotton") });

describe("T-357 F-X2 batch-12 borderlines", () => {
  it("rejects beach 30° joggers; keeps beach shorts clean", () => {
    expect(tasteCompatible([whiteTee, greyJoggers, tanSandals], "beach", 30)).toBe(false);
    expect(tasteCompatible([whiteTee, creamShorts, tanSandals], "beach", 30)).toBe(true);
  });

  it("rejects wedding 12° velvet dress + black loafers with note; heels stay clean", () => {
    const row63 = [velvetDress, blackLoafers, blackBag];
    expect(tasteCompatible(row63, "wedding", 12)).toBe(false);
    expect(occasionTastePenalty(row63, "wedding", 12, true).notes).toContain("loafers don't belong at a wedding");
    expect(tasteCompatible([velvetDress, blackHeels, blackBag], "wedding", 12)).toBe(true);
  });

  it("rejects office 18° sandals and chiffon with existing office note; clean office stays clean", () => {
    const row95 = [whiteBlouse, blackTrousers, tanSandals];
    expect(tasteCompatible(row95, "office", 18)).toBe(false);
    expect(occasionTastePenalty(row95, "office", 18, true).notes).toContain("too casual for the office");
    const row70 = [chiffonDress, tanSandals, leatherJacket];
    expect(tasteCompatible(row70, "office", 18)).toBe(false);
    expect(tasteCompatible([whiteBlouse, blackTrousers, blackLoafers], "office", 18)).toBe(true);
  });

  it("rejects boxy leather jacket at WFH 12° with note; relaxed cotton jacket stays clean", () => {
    const row88 = [creamSweater, blueJeans, leatherJacket, whiteSneakers];
    expect(tasteCompatible(row88, "work-from-home", 12)).toBe(false);
    expect(occasionTastePenalty(row88, "work-from-home", 12, true).notes).toContain(
      "a leather jacket isn't for staying in",
    );
    expect(tasteCompatible([creamSweater, blueJeans, cottonJacket, whiteSneakers], "work-from-home", 12)).toBe(true);
  });
});
