import { describe, expect, it } from "vitest";
import { colorHarmony } from "../src";

function mass(primary: string, extra: Record<string, number> = {}): Record<string, number> {
  return { [primary]: 1, ...extra };
}

describe("T-085 oracle color fixes (F-O3/F-O4)", () => {
  it("F-O3: two-color navy+black loses the all-neutral bonus and is penalised", () => {
    const clash = colorHarmony(["navy", "black"], { navy: 1, black: 1 });
    const clean = colorHarmony(["navy", "grey"], { navy: 1, grey: 1 });
    expect(clash.text).toContain("navy and black");
    expect(clash.text).not.toContain("all-neutral");
    expect(clash.score).toBeLessThan(clean.score - 0.2);
  });

  it("F-O3: navy+black with a third color reads as deliberate contrast (2-color exception)", () => {
    const contrast = colorHarmony(
      ["navy", "black", "white"],
      { navy: 1, black: 1, white: 1 },
    );
    const twoColor = colorHarmony(["navy", "black"], { navy: 1, black: 1 });
    expect(contrast.text).not.toContain("navy and black");
    expect(contrast.text).toContain("all-neutral");
    expect(contrast.score).toBeGreaterThan(twoColor.score);
  });

  it("F-O4: warm clash families are penalised (rust+yellow, orange+red)", () => {
    const rustYellow = colorHarmony(["rust", "yellow"], { rust: 1, yellow: 1 });
    const rustCream = colorHarmony(["rust", "cream"], { rust: 1, cream: 1 });
    expect(rustYellow.text).toContain("rust and yellow");
    expect(rustYellow.score).toBeLessThan(rustCream.score - 0.1);

    const orangeRed = colorHarmony(["orange", "red"], { orange: 1, red: 1 });
    expect(orangeRed.text).toContain("orange and red");

    // T-108: rust+red warm stack (batch-04 #49/#52 office leak)
    const rustRed = colorHarmony(["rust", "red"], { rust: 1, red: 1 });
    expect(rustRed.text).toContain("rust and red");
    expect(rustRed.score).toBeLessThan(colorHarmony(["rust", "black"], { rust: 1, black: 1 }).score - 0.05);
  });
});

describe("T-086 shoe-pop cohesion + multi-warm", () => {
  it("penalises a red accent pop over an all-cool core", () => {
    const isolated = colorHarmony(["teal", "red"], { teal: 1, red: 0.4 });
    expect(isolated.text).toContain("isolated warm pop");
    expect(isolated.text).not.toContain("deliberate complementary pop");
    // A non-red warm accent over a cool core keeps the normal pop.
    const rustPop = colorHarmony(["teal", "rust"], { teal: 1, rust: 0.4 });
    expect(rustPop.text).toContain("deliberate complementary pop");
  });

  it("penalises three or more stacked warm tones", () => {
    const three = colorHarmony(
      ["rust", "orange", "pink"],
      { rust: 1, orange: 1, pink: 1 },
    );
    expect(three.text).toContain("too many warm tones");
  });
});

describe("T-090 equity / warm-stack generalisation rules", () => {
  it("penalises a warm stack grounded in brown/tan neutrals", () => {
    const grounded = colorHarmony(["rust", "yellow", "brown"], { rust: 1, yellow: 1, brown: 0.3 });
    const clean = colorHarmony(["rust", "yellow", "black"], { rust: 1, yellow: 1, black: 0.3 });
    expect(grounded.text).toContain("earthy neutrals");
    expect(grounded.score).toBeLessThan(clean.score - 0.4);
  });

  it("penalises pink+green loud complements outside party/date only", () => {
    const casual = colorHarmony(["pink", "green"], { pink: 1, green: 1 }, [], true, "casual");
    const party = colorHarmony(["pink", "green"], { pink: 1, green: 1 }, [], true, "party");
    expect(casual.text).toContain("loud complementary");
    expect(casual.score).toBeLessThan(party.score - 0.5);
  });
});
