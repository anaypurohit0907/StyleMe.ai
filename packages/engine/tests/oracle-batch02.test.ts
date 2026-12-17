import { describe, expect, it } from "vitest";
import { emptyPreference } from "@styleme/schema";
import type { Garment, GarmentAttrs, Slot } from "@styleme/schema";
import { colorHarmony } from "../src/color";
import { colorRule, formalityRule, heatFormalityPenalty, occasionCompatible, occasionTastePenalty } from "../src/rules";
import { makeContext } from "./helpers";

function item(id: string, slot: Slot, over: Partial<GarmentAttrs> = {}): Garment {
  return {
    id,
    attrs: {
      slot,
      colors: ["white"],
      pattern: "solid",
      fit: "regular",
      formality: 2,
      season: "all",
      material: "light",
      ...over,
    },
    status: "available",
    photoRef: "",
    addedAt: 0,
    lastWornAt: null,
    corrections: [],
  };
}

describe("T-097 batch-02 generalizing rules", () => {
  const f2Top = item("t", "top", { formality: 2 });
  const f2Bottom = item("b", "bottom", { formality: 2 });
  const f2Shoes = item("s", "shoes", { formality: 2 });
  const f3Top = item("t3", "top", { formality: 3, colors: ["teal"] });
  const f3Bottom = item("b3", "bottom", { formality: 3, colors: ["grey"] });
  const f4Shoes = item("s4", "shoes", { formality: 4, colors: ["black"] });
  const f5Shoes = item("s5", "shoes", { formality: 5, colors: ["black"] });
  const f4Dress = item("d4", "dress", { formality: 4, colors: ["red"] });
  const f5Dress = item("d5", "dress", { formality: 5, colors: ["black"] });

  it("F-N1: continuous temperature×formality curve starts below old gym24/beach30 scopes", () => {
    expect(heatFormalityPenalty([f2Top, f3Bottom, f2Shoes], 22, "gym").penalty).toBeGreaterThan(
      heatFormalityPenalty([f2Top, f2Bottom, f2Shoes], 22, "gym").penalty + 0.5,
    );
    expect(heatFormalityPenalty([f2Top, f2Bottom, f2Shoes], 20, "gym").penalty).toBe(0);
    expect(heatFormalityPenalty([f3Top, f2Bottom, f2Shoes], 28, "beach").penalty).toBeGreaterThan(0.5);
    expect(
      heatFormalityPenalty([f2Top, f2Bottom, item("acc3", "accessory", { formality: 3 })], 28, "beach").penalty,
    ).toBeGreaterThan(0);
  });

  it("F-N2/F-N3: office floor/cap, casual cap, errands hot ceiling, gym/beach low-formality are penalties, not hard rejects", () => {
    // T-097 sparse-wardrobe fix: these taste gates are strong scoring
    // penalties so sparse 3-piece wardrobes still get a least-bad outfit.
    expect(occasionTastePenalty([f2Top, f2Bottom, f2Shoes], "office").penalty).toBeGreaterThan(1);
    expect(occasionTastePenalty([f5Dress, f2Shoes], "office").penalty).toBeGreaterThan(1);
    expect(occasionTastePenalty([f4Dress, f5Shoes], "office").penalty).toBeGreaterThan(1);
    expect(occasionTastePenalty([f5Dress, f2Shoes], "casual").penalty).toBeGreaterThan(1);
    expect(occasionTastePenalty([f4Dress, f2Shoes], "casual").penalty).toBeGreaterThan(1);
    expect(occasionTastePenalty([f3Top, f2Bottom, f2Shoes], "errands", 28).penalty).toBeGreaterThan(1);
    expect(occasionTastePenalty([f2Top, f2Bottom, f4Shoes], "errands", 28).penalty).toBeGreaterThan(1);
    expect(occasionTastePenalty([f3Top, f2Bottom, f2Shoes], "errands", 16).penalty).toBe(0);
    expect(occasionTastePenalty([f3Top, f2Bottom, f2Shoes], "gym", 22).penalty).toBeGreaterThan(0.5);
    expect(occasionTastePenalty([f3Top, f2Bottom, f2Shoes], "beach", 28).penalty).toBeGreaterThan(0.5);
    expect(occasionCompatible([f2Top, f2Bottom, f2Shoes], "office")).toBe(false); // pre-existing band gate (T-079)
    expect(occasionCompatible([f3Top, f2Bottom, f2Shoes], "gym", 22)).toBe(true);
  });

  it("F-N2: date shoe-over-body chasm is a soft penalty, not candidate rejection", () => {
    const rc = {
      context: makeContext({ occasion: "date" }),
      prefs: emptyPreference(),
      wardrobeHasNeutral: true,
    };
    const gap = formalityRule([f2Top, f3Bottom, f4Shoes], rc);
    const clean = formalityRule([f2Top, f3Bottom, f2Shoes], rc);
    expect(Number.isFinite(gap.score)).toBe(true);
    expect(gap.score).toBeLessThan(clean.score - 0.3);
    expect(occasionCompatible([f2Top, f3Bottom, f4Shoes], "date")).toBe(true);
  });

  it("F-N4: loud complementary pairs take a strong penalty (never -Infinity) outside party", () => {
    const rc = {
      context: makeContext({ occasion: "casual" }),
      prefs: emptyPreference(),
      wardrobeHasNeutral: true,
    };
    const outfit = [
      item("pink", "top", { colors: ["pink"] }),
      item("green", "bottom", { colors: ["green"] }),
      item("tan", "shoes", { colors: ["tan"] }),
    ];
    const loud = colorRule(outfit, rc).score;
    const clean = colorRule(
      [item("pink", "top", { colors: ["pink"] }), item("black", "bottom", { colors: ["black"] }), item("tan", "shoes", { colors: ["tan"] })],
      rc,
    ).score;
    expect(Number.isFinite(loud)).toBe(true);
    expect(loud).toBeLessThan(clean - 1.0);
    const tealRedDate = {
      ...rc,
      context: makeContext({ occasion: "date" }),
    };
    const dateLoud = colorRule(
      [item("teal", "top", { colors: ["teal"] }), item("red", "bottom", { colors: ["red"] }), item("s", "shoes", { colors: ["black"] })],
      tealRedDate,
    ).score;
    expect(Number.isFinite(dateLoud)).toBe(true);
    expect(dateLoud).toBeLessThan(clean - 1.0);
    const orangeGreenDate = {
      ...rc,
      context: makeContext({ occasion: "date" }),
    };
    expect(
      Number.isFinite(
        colorRule(
          [item("orange", "top", { colors: ["orange"] }), item("green", "bottom", { colors: ["green"] }), item("s2", "shoes", { colors: ["tan"] })],
          orangeGreenDate,
        ).score,
      ),
    ).toBe(true);
    const redPop = colorHarmony(["teal", "red"], { teal: 1, red: 0.4 }, [], true, "date");
    const rustPop = colorHarmony(["teal", "rust"], { teal: 1, rust: 0.4 }, [], true, "date");
    expect(redPop.score).toBeLessThan(rustPop.score - 0.5);
    const pinkRed = colorHarmony(["pink", "red"], { pink: 1.4, red: 0.4 }, [], true, "party");
    expect(pinkRed.text).toContain("pink core");
  });

  it("F-N5: navy+black core with tan accessory is still an accidental dark mismatch", () => {
    const bad = colorHarmony(["black", "navy", "tan"], { black: 1, navy: 0.8, tan: 0.3 }, [], true);
    const whiteContrast = colorHarmony(
      ["black", "navy", "white"],
      { black: 1, navy: 0.8, white: 1 },
      [],
      true,
    );
    expect(bad.text).toContain("navy and black");
    expect(whiteContrast.text).not.toContain("navy and black");
  });
});
