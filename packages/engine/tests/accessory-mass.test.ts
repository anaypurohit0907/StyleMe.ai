import { describe, expect, it } from "vitest";
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { accessoryMassAdjustment, accessoryStatement } from "../src/rules";

/**
 * T-150 (D17): accessory statement-mass consumers. Soft-additive like
 * coherenceAdjustment — exact 0 without silhouette.coverage + vibrancy
 * (legacy no-op is the load-bearing guarantee for the oracle/A-B gates).
 */

function item(id: string, over: Partial<GarmentAttrs>): Garment {
  return {
    id,
    attrs: {
      slot: "top",
      colors: ["white"],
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

function accessory(over: Partial<GarmentAttrs>): Garment {
  return item("acc", { slot: "accessory", colors: ["gold"], ...over });
}

function body(over: Partial<GarmentAttrs> = {}): Garment {
  return item("body", { colors: ["navy"], ...over });
}

const BOLD = { silhouette: { fill: 0.9, aspect: 1, waistAt: null, widths: [0.5, 0.8, 0.5], coverage: 0.3 }, vibrancy: 0.9 };
const QUIET = { silhouette: { fill: 0.9, aspect: 1, waistAt: null, widths: [0.5, 0.8, 0.5], coverage: 0.05 }, vibrancy: 0.1 };

describe("accessoryStatement", () => {
  it("mass dominates: big neutral vs big bold", () => {
    const big = accessoryStatement(accessory({ ...BOLD, vibrancy: 0.05 }))!;
    const bold = accessoryStatement(accessory(BOLD))!;
    expect(big).toBeGreaterThan(0.09); // 0.3 * ~0.38
    expect(bold).toBeCloseTo(0.3 * (0.35 + 0.65 * 0.9), 5);
    expect(bold).toBeGreaterThan(big);
  });

  it("null without either input — legacy no-op basis", () => {
    expect(accessoryStatement(accessory({}))).toBeNull();
    expect(accessoryStatement(accessory({ vibrancy: 0.8 }))).toBeNull();
    expect(accessoryStatement(accessory({ silhouette: BOLD.silhouette }))).toBeNull();
  });
});

describe("accessoryMassAdjustment", () => {
  it("statement accessory at quiet occasions reads mismatched", () => {
    for (const occasion of ["office", "gym", "errands"] as const) {
      const r = accessoryMassAdjustment([body(), accessory(BOLD)], occasion);
      expect(r.score).toBe(-0.15);
      expect(r.text).toBe("a statement piece for a quiet day");
    }
  });

  it("quiet accessory at a party misses the moment", () => {
    const r = accessoryMassAdjustment([body(), accessory(QUIET)], "party");
    expect(r.score).toBe(-0.1);
    expect(r.text).toBe("the party look could use its statement piece");
  });

  it("statement accessory fits the party", () => {
    const r = accessoryMassAdjustment([body(), accessory(BOLD)], "party");
    expect(r.score).toBe(0);
  });

  it("single statement over neutral bodies is the deliberate pop", () => {
    const r = accessoryMassAdjustment(
      [body({ neutrality: 0.85 }), item("b2", { slot: "bottom", colors: ["grey"], neutrality: 0.9 }), accessory(BOLD)],
      "date",
    );
    expect(r.score).toBe(0.1);
    expect(r.text).toBe("one statement piece carries the look");
  });

  it("no bonus when a body piece isn't neutral", () => {
    const r = accessoryMassAdjustment(
      [body({ neutrality: 0.4 }), item("b2", { slot: "bottom", colors: ["grey"], neutrality: 0.9 }), accessory(BOLD)],
      "date",
    );
    expect(r.score).toBe(0);
  });

  it("no bonus with two accessories (ambiguous statement)", () => {
    const r = accessoryMassAdjustment([body({ neutrality: 0.85 }), accessory(BOLD), accessory(BOLD)], "date");
    expect(r.score).toBe(0);
  });

  it("exact 0 without silhouette/vibrancy — legacy records untouched", () => {
    const r = accessoryMassAdjustment([body(), accessory({})], "office");
    expect(r).toEqual({ score: 0 });
  });

  it("no accessories at all = 0, never punished", () => {
    expect(accessoryMassAdjustment([body()], "party")).toEqual({ score: 0 });
  });
});
