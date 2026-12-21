import { describe, expect, it } from "vitest";
import type { Correction, GarmentAttrs } from "@styleme/schema";
import { applyCorrections, diffCorrections } from "@styleme/schema/corrections";

const BASE: GarmentAttrs = {
  slot: "accessory",
  colors: ["grey"],
  pattern: "solid",
  fit: "regular",
  formality: 1,
  season: "cool",
  material: "medium",
};

function correction(over: Partial<Correction>): Correction {
  return { field: "slot", from: "accessory", to: "top", at: 1, ...over };
}

describe("tag corrections", () => {
  it("diffs only fields that changed", () => {
    const edited: GarmentAttrs = {
      ...BASE,
      slot: "top",
      colors: ["rust", "tan"],
      formality: 4,
    };
    expect(diffCorrections(BASE, edited, 100)).toEqual([
      { field: "slot", from: "accessory", to: "top", at: 100 },
      { field: "colors", from: "grey", to: "rust,tan", at: 100 },
      { field: "formality", from: "1", to: "4", at: 100 },
    ]);
  });

  it("returns nothing when the draft is unchanged", () => {
    expect(diffCorrections(BASE, { ...BASE, colors: [...BASE.colors] }, 100)).toEqual([]);
  });

  it("applies the latest correction per field", () => {
    const model: GarmentAttrs = { ...BASE, slot: "bottom", formality: 2 };
    const applied = applyCorrections(model, [
      correction({ field: "slot", to: "top", at: 1 }),
      correction({ field: "slot", from: "top", to: "outerwear", at: 2 }),
      correction({ field: "formality", from: "2", to: "5", at: 3 }),
    ]);
    expect(applied.slot).toBe("outerwear");
    expect(applied.formality).toBe(5);
  });

  it("drops unknown enum values and survives stale colors", () => {
    const model: GarmentAttrs = { ...BASE, slot: "bottom", colors: ["navy"] };
    const applied = applyCorrections(model, [
      correction({ field: "slot", to: "gown", at: 1 }),
      correction({ field: "colors", from: "navy", to: "navy,chartreuse", at: 2 }),
      correction({ field: "pattern", to: "unicorn", at: 3 }),
    ]);
    expect(applied.slot).toBe("bottom");
    expect(applied.colors).toEqual(["navy"]);
    expect(applied.pattern).toBe("solid");
  });

  it("parses formality strictly", () => {
    const applied = applyCorrections(BASE, [
      correction({ field: "formality", from: "1", to: "3abc", at: 1 }),
      correction({ field: "formality", from: "1", to: "9", at: 2 }),
    ]);
    expect(applied.formality).toBe(5);
  });

  it("is a no-op with no corrections", () => {
    expect(applyCorrections(BASE, [])).toBe(BASE);
  });

  it("T-107: diffs fabric edits on the class (not the object) and applies them", () => {
    const withFabric: GarmentAttrs = {
      ...BASE,
      fabric: { class: "cotton", confidence: 0.8 },
    };
    const edited: GarmentAttrs = {
      ...withFabric,
      fabric: { class: "wool", confidence: 1 },
    };
    expect(diffCorrections(withFabric, edited, 100)).toEqual([
      { field: "fabric", from: "cotton", to: "wool", at: 100 },
    ]);
    // No fabric on the draft -> the field is untouched (no "[object Object]").
    expect(diffCorrections(BASE, { ...BASE, season: "warm" }, 100)).toEqual([
      { field: "season", from: "cool", to: "warm", at: 100 },
    ]);
    const applied = applyCorrections(withFabric, [
      correction({ field: "fabric", from: "cotton", to: "leather", at: 1 }),
    ]);
    expect(applied.fabric).toEqual({ class: "leather", confidence: 1 });
  });

  it("T-173: custom colorHsv edits diff, apply on re-scan, and clear stale HSV on colors edits", () => {
    const withHsv: GarmentAttrs = {
      ...BASE,
      colors: ["green"],
      colorHsv: [{ h: 110.5, s: 0.4, v: 0.85 }],
    };
    const custom: GarmentAttrs = {
      ...withHsv,
      colorHsv: [{ h: 125.2, s: 0.55, v: 0.9 }],
    };
    // HSV-only change still produces a correction (rides the flywheel).
    expect(diffCorrections(withHsv, custom, 100)).toEqual([
      { field: "colorHsv", from: "110.5,0.4,0.85", to: "125.2,0.55,0.9", at: 100 },
    ]);
    // Re-scan: model attrs have no colorHsv -> correction restores the shade.
    const rescanned: GarmentAttrs = { ...BASE, colors: ["green"] };
    expect(applyCorrections(rescanned, diffCorrections(withHsv, custom, 100)).colorHsv).toEqual([
      { h: 125.2, s: 0.55, v: 0.9 },
    ]);
    // Colors change without colorHsv clears stale parallel HSV.
    expect(applyCorrections(withHsv, [correction({ field: "colors", from: "green", to: "red", at: 2 })]).colorHsv).toBeUndefined();
    // Same-timestamp colors + colorHsv corrections (item-sheet save order) both apply.
    const both = applyCorrections(rescanned, [
      correction({ field: "colors", from: "green", to: "red", at: 3 }),
      correction({ field: "colorHsv", from: "125.2,0.55,0.9", to: "0,0.7,0.8", at: 3 }),
    ]);
    expect(both.colors).toEqual(["red"]);
    expect(both.colorHsv).toEqual([{ h: 0, s: 0.7, v: 0.8 }]);
    // Out-of-range / malformed values ignored; empty to clears.
    expect(applyCorrections(withHsv, [correction({ field: "colorHsv", from: "", to: "999,0.5,0.5", at: 1 })]).colorHsv).toEqual(withHsv.colorHsv);
    expect(applyCorrections(withHsv, [correction({ field: "colorHsv", from: "", to: "bad", at: 1 })]).colorHsv).toEqual(withHsv.colorHsv);
    expect(applyCorrections(withHsv, [correction({ field: "colorHsv", from: "", to: "", at: 1 })]).colorHsv).toBeUndefined();
    // Length mismatch vs colors ignored.
    expect(
      applyCorrections(
        { ...BASE, colors: ["green", "black"] },
        [correction({ field: "colorHsv", from: "", to: "10,0.5,0.5", at: 1 })],
      ).colorHsv,
    ).toBeUndefined();
  });

  it("T-135: clearing fabric records to:'' and removes the model read on re-scan", () => {
    const withFabric: GarmentAttrs = {
      ...BASE,
      fabric: { class: "cotton", confidence: 0.8 },
    };
    expect(diffCorrections(withFabric, BASE, 100)).toEqual([
      { field: "fabric", from: "cotton", to: "", at: 100 },
    ]);
    const cleared = applyCorrections(withFabric, [
      correction({ field: "fabric", from: "cotton", to: "", at: 1 }),
    ]);
    expect(cleared.fabric).toBeUndefined();
  });
});
