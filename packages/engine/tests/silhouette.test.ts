import { describe, expect, it } from "vitest";
import { GarmentSchema, type Garment } from "@styleme/schema";
import { heatFormalityPenalty } from "../src/rules";

/**
 * T-115 slice 1: silhouette-derived bulk in the heat clause.
 * Contract: absent silhouette = byte-identical legacy scores; measured fill
 * ≥0.75 ramps a bulk penalty on top.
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
    id: "t",
    attrs: {
      slot: "top",
      colors: ["white"],
      pattern: "solid",
      fit: "regular",
      formality: 2,
      season: "all",
      material: "medium",
      ...over,
    },
  } as Garment;
}

const SIL = (fill: number) => ({ fill, aspect: 1.2, waistAt: null, widths: [1, 1, 1] as [number, number, number] });

describe("T-115 silhouette bulk in heat", () => {
  it("absent silhouette = exact legacy score (golden no-op)", () => {
    const items = [garment({})];
    const withLegacy = heatFormalityPenalty(items, 30, "casual");
    expect(withLegacy.penalty).toBe(0);
    expect(withLegacy.notes).toEqual([]);
  });

  it("low fill (woven shirt ≈0.4) adds nothing at 30°", () => {
    const items = [garment({ silhouette: SIL(0.4) })];
    const res = heatFormalityPenalty(items, 30, "casual");
    expect(res.penalty).toBe(0);
    expect(res.notes).toEqual([]);
  });

  it("puffer fill 0.9 ramps the bulk penalty + note", () => {
    const items = [garment({ silhouette: SIL(0.9) })];
    const res = heatFormalityPenalty(items, 30, "casual");
    expect(res.penalty).toBeGreaterThan(0);
    expect(res.notes).toContain("bulky pieces in the heat");
  });

  it("bulk stacks with material: heavy + fill 0.9 > heavy alone", () => {
    const heavy = heatFormalityPenalty([garment({ material: "heavy" })], 30, "casual");
    const heavyPuffer = heatFormalityPenalty(
      [garment({ material: "heavy", silhouette: SIL(0.9) })],
      30,
      "casual",
    );
    expect(heavyPuffer.penalty).toBeGreaterThan(heavy.penalty);
  });

  it("below 26° the bulk clause never fires", () => {
    const items = [garment({ silhouette: SIL(1) })];
    expect(heatFormalityPenalty(items, 24, "casual").penalty).toBe(0);
  });

  it("schema round-trip accepts silhouette profiles and enforces the aspect bound (T-117)", () => {
    const ok = GarmentSchema.safeParse({
      ...base,
      id: "s1",
      attrs: garment({
        silhouette: { fill: 0.9, aspect: 10, waistAt: 0.5, widths: [0.8, 0.7, 0.9] },
      }).attrs,
    });
    expect(ok.success).toBe(true);
    const tooTall = GarmentSchema.safeParse({
      ...base,
      id: "s2",
      attrs: garment({
        silhouette: { fill: 0.9, aspect: 10.01, waistAt: null, widths: [1, 1, 1] },
      }).attrs,
    });
    expect(tooTall.success).toBe(false);
  });
});
