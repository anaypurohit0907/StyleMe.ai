import { describe, expect, it } from "vitest";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { occasionTastePenalty, tasteCompatible } from "../src/rules";

/**
 * T-334 — batch-09 Anay verdict F-U4 (row 70): velvet body pieces read
 * evening-only — daytime casual/errands (day-out, casual, errands, festival)
 * route to least-bad with an honest note; date/party/wedding keep velvet.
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
const COTTON = { fabric: { class: "cotton" as const, confidence: 0.9 } };

const redVelvetTop = item("t", {
  slot: "top",
  colors: ["red"],
  formality: 3,
  fit: "skin-tight",
  subtype: "sweater",
  ...VELVET,
});
const blackVelvetTrousers = item("b", {
  slot: "bottom",
  colors: ["black"],
  formality: 4,
  fit: "tailored",
  subtype: "trousers",
  ...VELVET,
});
const blackHeels = item("h", { slot: "shoes", colors: ["black"], formality: 4, subtype: "heels" });
const blackBag = item("a", {
  slot: "accessory",
  colors: ["black"],
  formality: 3,
  subtype: "bag",
  ...LEATHER,
});
const whiteBlouse = item("wb", {
  slot: "top",
  colors: ["white"],
  formality: 3,
  subtype: "blouse",
  ...COTTON,
});
const blueJeans = item("j", {
  slot: "bottom",
  colors: ["blue"],
  formality: 2,
  subtype: "jeans",
  ...COTTON,
});
const blackLoafers = item("l", {
  slot: "shoes",
  colors: ["black"],
  formality: 3,
  subtype: "loafers",
  ...LEATHER,
});
const velvetDress = item("d", {
  slot: "dress",
  colors: ["black"],
  formality: 4,
  fit: "tailored",
  subtype: "dress",
  ...VELVET,
});

describe("T-334 F-U4 daytime velvet demotion", () => {
  it("rejects batch-09 row 70 shape (day-out 22°: double velvet + heels) in preferred pool", () => {
    const row70 = [redVelvetTop, blackVelvetTrousers, blackHeels, blackBag];
    expect(tasteCompatible(row70, "day-out", 22)).toBe(false);
    const pen = occasionTastePenalty(row70, "day-out", 22, true);
    expect(pen.notes.join(" ")).toContain("velvet reads too dressy for daytime");
    expect(pen.penalty).toBeGreaterThanOrEqual(2.4);
  });

  it("demotes velvet in casual/errands/festival families", () => {
    const velvetOutfit = [velvetDress, blackHeels, blackBag];
    for (const occasion of ["casual", "errands", "festival"] as const) {
      expect(tasteCompatible(velvetOutfit, occasion, 22)).toBe(false);
      expect(occasionTastePenalty(velvetOutfit, occasion, 22, true).notes.join(" ")).toContain(
        "velvet reads too dressy for daytime",
      );
    }
  });

  it("keeps evening families velvet-friendly (date/party/wedding)", () => {
    const velvetOutfit = [velvetDress, blackHeels, blackBag];
    for (const occasion of ["date-night", "party", "wedding"] as const) {
      expect(tasteCompatible(velvetOutfit, occasion, 22)).toBe(true);
      expect(occasionTastePenalty(velvetOutfit, occasion, 22, true).notes.join(" ")).not.toContain(
        "velvet reads too dressy for daytime",
      );
    }
  });

  it("keeps clean day-out 22° cotton look clean", () => {
    const clean = [whiteBlouse, blueJeans, blackLoafers, blackBag];
    expect(tasteCompatible(clean, "day-out", 22)).toBe(true);
    expect(occasionTastePenalty(clean, "day-out", 22, true).notes.join(" ")).not.toContain(
      "velvet reads too dressy for daytime",
    );
  });

  it("does not duplicate the stay-home note with the daytime note", () => {
    const stay = occasionTastePenalty([velvetDress, blackHeels], "stay-home", 21, true);
    expect(stay.notes.join(" ")).toContain("too dressed up for staying in");
    expect(stay.notes.join(" ")).not.toContain("velvet reads too dressy for daytime");
  });
});
