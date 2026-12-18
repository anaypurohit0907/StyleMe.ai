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

describe("T-107 fabric-weight refinement of the material bands", () => {
  it("≥27° + confident fabric:wool on a medium-tagged garment → −0.4 'heavy fabric for a hot day'", () => {
    const items = [
      item("t", { slot: "top", colors: ["white"], material: "medium", fabric: { class: "wool", confidence: 0.9 } }),
      item("b", { slot: "bottom", colors: ["blue"], material: "light" }),
    ];
    const res = run(items, "party", 28);
    expect(res.score).toBeCloseTo(-0.4, 5);
    expect(res.text.toLowerCase()).toContain("heavy fabric for a hot day");
  });

  it("≥27° + confident fabric:linen overrides a heavy tag → all-light +0.3 'breathable'", () => {
    const items = [
      item("t", { slot: "top", colors: ["white"], material: "light", fabric: { class: "linen", confidence: 0.9 } }),
      item("b", { slot: "bottom", colors: ["blue"], material: "light", fabric: { class: "linen", confidence: 0.9 } }),
      // Heavy tag on the accessory (heat-formality penalty reads the raw tag;
      // accessory is exempt anyway) — fabric confidently overrides it to light,
      // so the all-light branch fires instead of the −0.4 heavy band.
      item("a", { slot: "accessory", colors: ["grey"], material: "heavy", fabric: { class: "linen", confidence: 0.9 } }),
    ];
    const res = run(items, "party", 28);
    expect(res.score).toBeCloseTo(0.3, 5);
    expect(res.text.toLowerCase()).toContain("breathable fabrics for the heat");
  });

  it("fabric below the 0.6 confidence floor is ignored (legacy material read)", () => {
    const items = [
      item("t", { slot: "top", colors: ["white"], material: "medium", fabric: { class: "wool", confidence: 0.4 } }),
      item("b", { slot: "bottom", colors: ["blue"], material: "light" }),
    ];
    const res = run(items, "party", 28);
    // medium + light at >=27: the non-all-light/non-heavy else band = +0.1.
    expect(res.score).toBeCloseTo(0.1, 5);
    expect(res.text.toLowerCase()).not.toContain("heavy fabric for a hot day");
  });

  it("fabric '__none__' is ignored regardless of confidence", () => {
    const items = [
      item("t", { slot: "top", colors: ["white"], material: "medium", fabric: { class: "__none__", confidence: 0.99 } }),
      item("b", { slot: "bottom", colors: ["blue"], material: "light" }),
    ];
    const res = run(items, "party", 28);
    expect(res.score).toBeCloseTo(0.1, 5);
  });

  it("<5° + confident fabric:chiffon + no outerwear → extra −0.2 light-fabric penalty fires via fabric", () => {
    const items = [
      item("t", { slot: "top", colors: ["white"], material: "medium", fabric: { class: "chiffon", confidence: 0.8 } }),
      item("b", { slot: "bottom", colors: ["navy"], material: "medium", fabric: { class: "chiffon", confidence: 0.8 } }),
    ];
    const res = run(items, "casual", 2);
    expect(res.score).toBeCloseTo(-1.0, 5);
    expect(res.text.toLowerCase()).toContain("no outerwear in freezing weather");
  });
});

describe("T-127 weatherRule remaining branches", () => {
  // Neutral fixtures (f2, white/navy, medium): no heat-formality, no damp.
  const twoPiece = (): Garment[] => [
    item("t", { slot: "top", colors: ["white"], material: "medium" }),
    item("b", { slot: "bottom", colors: ["navy"], material: "medium" }),
  ];
  const withCoat = (): Garment[] => [
    ...twoPiece(),
    item("o", { slot: "outerwear", colors: ["grey"], material: "medium" }),
  ];

  it("rain + no outerwear → 13–19° +0.1 plus rain −0.3 = −0.2 'no cover for the rain'", () => {
    const res = run(twoPiece(), "casual", 15, true);
    expect(res.score).toBeCloseTo(-0.2, 5);
    expect(res.text.toLowerCase()).toContain("no cover for the rain");
  });

  it("rain + outerwear → 13–19° +0.1 plus rain +0.2 = +0.3 'covered for the rain'", () => {
    const res = run(withCoat(), "casual", 15, true);
    expect(res.score).toBeCloseTo(0.3, 5);
    expect(res.text.toLowerCase()).toContain("covered for the rain");
  });

  it("dry 15° + outerwear → +0.1 'a light layer is on hand', no rain notes", () => {
    const res = run(withCoat(), "casual", 15, false);
    expect(res.score).toBeCloseTo(0.1, 5);
    expect(res.text.toLowerCase()).toContain("a light layer is on hand");
    expect(res.text.toLowerCase()).not.toContain("rain");
  });

  it("dry 15° + no outerwear → +0.1 with no band note (default sentence)", () => {
    const res = run(twoPiece(), "casual", 15, false);
    expect(res.score).toBeCloseTo(0.1, 5);
    expect(res.text.toLowerCase()).not.toContain("layer");
    expect(res.text.toLowerCase()).not.toContain("rain");
  });

  it("dry 22° + outerwear → −0.1 'outerwear probably not needed' (19–27 band)", () => {
    const res = run(withCoat(), "casual", 22, false);
    expect(res.score).toBeCloseTo(-0.1, 5);
    expect(res.text.toLowerCase()).toContain("outerwear probably not needed");
  });

  it("dry 22° + no outerwear → +0.2 'the temperature is just right'", () => {
    const res = run(twoPiece(), "casual", 22, false);
    expect(res.score).toBeCloseTo(0.2, 5);
    expect(res.text.toLowerCase()).toContain("the temperature is just right");
  });

  it("rain 22° + outerwear → 19–27 −0.1 plus rain +0.2 = +0.1", () => {
    const res = run(withCoat(), "casual", 22, true);
    expect(res.score).toBeCloseTo(0.1, 5);
    expect(res.text.toLowerCase()).toContain("covered for the rain");
  });
});
