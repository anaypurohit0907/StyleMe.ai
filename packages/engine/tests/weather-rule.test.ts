/**
 * T-116 — deterministic pins for weatherRule's material-dependent bands.
 *
 * `weatherRule` (packages/engine/src/rules.ts) scores four material-driven
 * adjustments that no test asserted before (notes had zero occurrences in
 * the suite). These exact branches are where T-107 Phase B (fabric-weight
 * in temperature rules) lands — pin behavior BEFORE the fabric work.
 *
 * Isolation notes:
 *  - `heatFormalityPenalty` (inside weatherRule) only fires for body/shoe
 *    heavy at ≥26° or outdoor structured/dark; fixtures below keep heat
 *    penalties at 0 so deltas are weatherRule's own.
 *  - Case 2 puts the heavy material on an accessory so weatherRule's
 *    `materials.includes("heavy")` branch is exercised without the body
 *    heat penalty (−0.6) masking the exact −0.4.
 *  - reasonSentence capitalizes the first note, so text pins compare lowercased.
 *  - No autumn-family colors in the ≥27° fixtures → no autumn damp.
 */
import { describe, expect, it } from "vitest";
import type { Garment, GarmentAttrs, Occasion } from "@styleme/schema";
import { weatherRule } from "../src/rules";
import { makeContext } from "./helpers";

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

function run(items: Garment[], occasion: Occasion, tempC: number, isRaining = false) {
  const ctx = makeContext({ occasion, tempC, isRaining });
  return weatherRule(items, { context: ctx } as never);
}

describe("T-116 weatherRule material bands", () => {
  it("≥27° + all-light materials → +0.3 'breathable fabrics for the heat'", () => {
    const items = [
      item("t", { slot: "top", colors: ["white"], material: "light" }),
      item("b", { slot: "bottom", colors: ["blue"], material: "light" }),
      item("s", { slot: "shoes", colors: ["white"], material: "light" }),
    ];
    const res = run(items, "party", 28);
    expect(res.score).toBeCloseTo(0.3, 5);
    expect(res.text.toLowerCase()).toContain("breathable fabrics for the heat");
  });

  it("≥27° + heavy present → −0.4 'heavy fabric for a hot day'", () => {
    const items = [
      item("t", { slot: "top", colors: ["white"], material: "light" }),
      item("b", { slot: "bottom", colors: ["blue"], material: "light" }),
      // Heavy on the accessory: triggers the weatherRule branch without the
      // body/shoe heat penalty, so the exact delta is isolated.
      item("a", { slot: "accessory", colors: ["grey"], material: "heavy" }),
    ];
    const res = run(items, "party", 28);
    expect(res.score).toBeCloseTo(-0.4, 5);
    expect(res.text.toLowerCase()).toContain("heavy fabric for a hot day");
  });

  it("5–13° + no outerwear + medium/heavy → +0.15 'fabrics warm enough for the day'", () => {
    const items = [
      item("t", { slot: "top", colors: ["white"], material: "medium" }),
      item("b", { slot: "bottom", colors: ["navy"], material: "light" }),
    ];
    const res = run(items, "casual", 10);
    expect(res.score).toBeCloseTo(0.15, 5);
    expect(res.text.toLowerCase()).toContain("fabrics warm enough for the day");
  });

  it("5–13° + no outerwear + all light → −0.15 'you might run cold'", () => {
    const items = [
      item("t", { slot: "top", colors: ["white"], material: "light" }),
      item("b", { slot: "bottom", colors: ["navy"], material: "light" }),
    ];
    const res = run(items, "casual", 10);
    expect(res.score).toBeCloseTo(-0.15, 5);
    expect(res.text.toLowerCase()).toContain("you might run cold");
  });

  it("<5° + light + no outerwear → −0.8 no-outerwear plus extra −0.2 light-fabric penalty", () => {
    const items = [
      item("t", { slot: "top", colors: ["white"], material: "light" }),
      item("b", { slot: "bottom", colors: ["navy"], material: "light" }),
    ];
    const res = run(items, "casual", 2);
    expect(res.score).toBeCloseTo(-1.0, 5);
    expect(res.text.toLowerCase()).toContain("no outerwear in freezing weather");
  });

  it("<5° + outerwear → +0.5 'layered for the cold' and no light-fabric penalty", () => {
    const items = [
      item("t", { slot: "top", colors: ["white"], material: "light" }),
      item("o", { slot: "outerwear", colors: ["navy"], material: "medium" }),
    ];
    const res = run(items, "casual", 2);
    expect(res.score).toBeCloseTo(0.5, 5);
    expect(res.text.toLowerCase()).toContain("layered for the cold");
    expect(res.text.toLowerCase()).not.toContain("you might run cold");
  });
});
