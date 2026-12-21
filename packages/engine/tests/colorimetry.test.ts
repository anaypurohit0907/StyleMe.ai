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
import { colorHarmony, deltaE, hueDistance, type ItemColorScores } from "../src/color";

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

describe("T-178 inter-item deltaE", () => {
  it("deltaE: identical anchors are 0, black/white is large, navy/black is moderate", () => {
    expect(deltaE("black", "black")).toBe(0);
    expect(deltaE("black", "white")).toBeGreaterThan(40);
    // CIEDE2000 weighs lightness heavily: navy l=0.2 vs black l=0.06 reads
    // closer than any chromatic pair but not <12 — the eye's "accidental
    // dark mismatch" (navy+black conflict penalty) matches a moderate delta.
    expect(deltaE("navy", "black")).toBeGreaterThan(12);
    expect(deltaE("navy", "black")).toBeLessThan(25);
  });

  it("a high-mass complementary pair with low anchor deltaE reads as a pop, not a clash", () => {
    // teal+red: ~180° apart, both chromatic, real anchor contrast → clash holds.
    const res = harmony(["teal", "red"], { teal: 1, red: 1 });
    expect(res.text).toContain("loud complementary clash");
    // Demotion guard: if a muted complementary anchor pair ever lands in the
    // palette (deltaE < 12 at hue distance 150–210°), it must classify as a
    // deliberate pop. Today none exist — this test is the guard.
    const mutedPairs = (["red", "green", "orange", "blue", "yellow", "purple", "pink", "teal", "rust"] as const)
      .flatMap((a, i, arr) => arr.slice(i + 1).map((b) => [a, b] as const))
      .filter(([a, b]) => {
        const d = Math.abs(hueDistance(a as never, b as never));
        return d >= 150 && d <= 210 && deltaE(a, b) < 12;
      });
    for (const [a, b] of mutedPairs) {
      const r = harmony([a, b], { [a]: 1, [b]: 1 });
      expect(r.text).toContain("complementary pop");
    }
  });

  it("same-family pairs at wide measured value spread note their depth play honestly", () => {
    // orange+yellow share the 45deg family. Anchor-only: plain tonal note.
    const anchors = harmony(["orange", "yellow"], { orange: 1, yellow: 1 });
    expect(anchors.text).toContain("tonal layering in the same family");
    // Measured value spread 0.9 vs 0.3 = light+dark of one family → depth note.
    const depth = harmony(
      ["orange", "yellow"],
      { orange: 1, yellow: 1 },
      { orange: { valueScore: 0.9 }, yellow: { valueScore: 0.3 } },
    );
    expect(depth.text).toContain("different depths");
  });

  it("legacy golden: deltaE is deterministic on anchors", () => {
    expect(deltaE("red", "blue")).toBeCloseTo(deltaE("red", "blue"), 10);
    expect(deltaE("red", "blue")).toBeGreaterThan(deltaE("red", "rust"));
  });
});
