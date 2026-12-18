/**
 * T-112 — continuous colorimetry consumers.
 *
 * Invariants under test:
 * 1. Legacy no-op: colorHarmony WITHOUT measured scores is bit-identical to
 *    the pre-T-112 behavior (golden scores).
 * 2. Measured neutrality outranks hue names for chromatic counting.
 * 3. Warmth scales the temperature-mix penalty (muted mix softer, vivid warmer).
 * 4. Measured vibrancy extends the deliberate-pop band below 150°.
 * 5. Measured value proximity reads as tonal layering (same bonus).
 */
import { describe, expect, it } from "vitest";
import { colorHarmony, type ItemColorScores } from "../src/color";

const base = { wardrobeHasNeutral: true } as const;

function harmony(
  colors: Parameters<typeof colorHarmony>[0],
  slotByColor: Record<string, number>,
  cim?: Partial<Record<string, ItemColorScores>>,
  occasion?: Parameters<typeof colorHarmony>[4],
) {
  return colorHarmony(colors, slotByColor, [], base.wardrobeHasNeutral, occasion, cim);
}

describe("T-112 continuous colorimetry", () => {
  it("legacy no-op: absent scores reproduce pre-T-112 behavior", () => {
    // Three chromatic colors at full mass: busy count penalty path.
    const legacy = harmony(["red", "blue", "green"], { red: 1, blue: 1, green: 1 });
    // Same call with undefined cim map explicitly.
    const explicit = harmony(["red", "blue", "green"], { red: 1, blue: 1, green: 1 }, {});
    expect(explicit.score).toBe(legacy.score);
    expect(explicit.text).toBe(legacy.text);
    // Golden: 3 chromatic (maxChromatic) => +0.55; warm/cool mix => -0.15*1 (no warmth data => factor 1).
    expect(legacy.score).toBeCloseTo(0.55 - 0.15, 5);
  });

  it("measured neutrality moves a hue-name chromatic into the neutral set", () => {
    // "red" that measures fully neutral (washed-out dye) should not count chromatic.
    const cim: Partial<Record<string, ItemColorScores>> = { red: { neutrality: 0.9 } };
    const res = harmony(["red", "black", "white"], { red: 1, black: 1, white: 0.5 }, cim);
    expect(res.text).toContain("monochrome");
  });

  it("warmth scales the temperature-mix penalty monotonically", () => {
    const colors = ["red", "blue"] as const;
    const mass = { red: 1, blue: 1 };
    const muted = harmony([...colors], mass, { red: { warmth: 0.1 }, blue: { warmth: 0.1 } });
    const neutral = harmony([...colors], mass, { red: { warmth: 0.5 }, blue: { warmth: 0.5 } });
    const vivid = harmony([...colors], mass, { red: { warmth: 0.9 }, blue: { warmth: 0.9 } });
    // Factor = 0.5 + meanWarm: 0.6, 1.0, 1.4 — penalty 0.09 / 0.15 / 0.21.
    expect(muted.score).toBeGreaterThan(neutral.score);
    expect(neutral.score).toBeGreaterThan(vivid.score);
    expect(muted.score - neutral.score).toBeCloseTo(0.15 * 0.4, 5);
  });

  it("measured vibrancy extends the deliberate-pop band below the clash threshold", () => {
    // red+green are 130° apart (below the 150° clash line) — normally no pop
    // note at all. A minor side that MEASURES loud still reads as a pop.
    const quiet = harmony(["red", "green"], { red: 1, green: 0.4 }, {});
    const loud = harmony(["red", "green"], { red: 1, green: 0.4 }, { green: { vibrancy: 0.8 } });
    expect(quiet.text).not.toContain("complementary pop");
    expect(loud.text).toContain("complementary pop");
  });

  it("measured value proximity reads as tonal layering across hue families", () => {
    // blue+purple are different hue families; same measured value band joins them.
    const noCim = harmony(["blue", "purple"], { blue: 1, purple: 1 }, {});
    const tonal = harmony(["blue", "purple"], { blue: 1, purple: 1 }, {
      blue: { valueScore: 0.45 },
      purple: { valueScore: 0.44 },
    });
    expect(tonal.text).toContain("tonal layering");
    expect(noCim.text).not.toContain("tonal layering");
  });

  it("partial scores never flip behavior they do not measure", () => {
    // warmth present but no neutrality: red stays chromatic (classification unchanged).
    const res = harmony(["red", "black"], { red: 1, black: 1 }, { red: { warmth: 0.9 } });
    expect(res.text).toContain("color count stays clean");
  });
});
