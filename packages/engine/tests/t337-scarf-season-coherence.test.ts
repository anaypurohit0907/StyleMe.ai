import { describe, expect, it } from "vitest";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { occasionTastePenalty } from "../src/rules";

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
    addedAt: Date.UTC(2026, 11, 1),
  };
}

const COTTON = { fabric: { class: "cotton" as const, confidence: 0.9 } };
const LINEN = { fabric: { class: "linen" as const, confidence: 0.9 } };
const KNIT = { fabric: { class: "knit" as const, confidence: 0.9 } };
const WOOL = { fabric: { class: "wool" as const, confidence: 0.9 } };
const SILK = { fabric: { class: "silk" as const, confidence: 0.9 } };

/**
 * T-337 — batch-09 F-U7: knit scarf + cotton shorts mixed-season coherence
 * (borderline rows 39/48/50/51). Least-bad-only demotion + note; cold
 * scarf + trousers stays clean; normal pass untouched (uniqueness-safe).
 */
describe("T-337 F-U7 scarf + shorts mixed-season coherence", () => {
  const knitScarf = g("a", "accessory", ["grey"], 2, { subtype: "scarf", ...KNIT });
  const woolScarf = g("a2", "accessory", ["grey"], 2, { subtype: "scarf", ...WOOL });
  const silkScarf = g("a3", "accessory", ["pink"], 2, { subtype: "scarf", ...SILK });
  const cottonShorts = g("b", "bottom", ["grey"], 2, { subtype: "shorts", ...COTTON });
  const cottonTee = g("t", "top", ["teal"], 1, { subtype: "t-shirt", ...COTTON });
  const linenBlouse = g("t2", "top", ["cream"], 2, { subtype: "blouse", fit: "relaxed", ...LINEN });
  const woolTrousers = g("b2", "bottom", ["grey"], 3, { subtype: "trousers", ...WOOL });
  const knitSweater = g("t3", "top", ["cream"], 3, { subtype: "sweater", fit: "relaxed", ...KNIT });

  it("row 48/50/51 shape: knit scarf + cotton shorts demoted in least-bad with note", () => {
    for (const outfit of [
      [linenBlouse, cottonShorts, knitScarf],
      [cottonTee, cottonShorts, knitScarf],
      [linenBlouse, cottonShorts, woolScarf],
    ]) {
      const pen = occasionTastePenalty(outfit, "party", 30, true);
      expect(pen.penalty).toBeGreaterThanOrEqual(2.4);
      expect(pen.notes).toContain("a knit scarf with summer pieces mixes seasons");
    }
  });

  it("row 39 shape (office rain least-bad) also demoted", () => {
    const pen = occasionTastePenalty([linenBlouse, cottonShorts, knitScarf], "office", 26, true);
    expect(pen.notes).toContain("a knit scarf with summer pieces mixes seasons");
  });

  it("cold outfit scarf + trousers stays clean", () => {
    const pen = occasionTastePenalty([knitSweater, woolTrousers, knitScarf], "office", 4, true);
    expect(pen.penalty).toBe(0);
    expect(pen.notes.join(" ")).not.toContain("mixes seasons");
  });

  it("silk scarf + shorts is not the warm-scarf mismatch; shorts alone clean", () => {
    expect(occasionTastePenalty([linenBlouse, cottonShorts, silkScarf], "party", 30, true).notes.join(" ")).not.toContain("mixes seasons");
    expect(occasionTastePenalty([cottonTee, cottonShorts], "party", 30, true).notes.join(" ")).not.toContain("mixes seasons");
  });

  it("normal (non-least-bad) pass is untouched — penalty 0 (uniqueness-safe)", () => {
    const pen = occasionTastePenalty([linenBlouse, cottonShorts, knitScarf], "party", 30);
    expect(pen.penalty).toBe(0);
    expect(pen.notes.join(" ")).not.toContain("mixes seasons");
  });
});
