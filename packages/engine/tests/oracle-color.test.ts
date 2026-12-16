import { describe, expect, it } from "vitest";
import { colorHarmony } from "../src";

function mass(primary: string, extra: Record<string, number> = {}): Record<string, number> {
  return { [primary]: 1, ...extra };
}

describe("T-085 oracle color fixes (F-O3/F-O4)", () => {
  it("F-O3: navy+black loses the all-neutral bonus and is penalised", () => {
    const clash = colorHarmony(["navy", "black"], { navy: 1, black: 1 });
    const clean = colorHarmony(["navy", "grey"], { navy: 1, grey: 1 });
    expect(clash.text).toContain("navy and black");
    expect(clash.text).not.toContain("all-neutral");
    expect(clash.score).toBeLessThan(clean.score - 0.2);
  });

  it("F-O4: warm clash families are penalised (rust+yellow, orange+red)", () => {
    const rustYellow = colorHarmony(["rust", "yellow"], { rust: 1, yellow: 1 });
    const rustCream = colorHarmony(["rust", "cream"], { rust: 1, cream: 1 });
    expect(rustYellow.text).toContain("rust and yellow");
    expect(rustYellow.score).toBeLessThan(rustCream.score - 0.1);

    const orangeRed = colorHarmony(["orange", "red"], { orange: 1, red: 1 });
    expect(orangeRed.text).toContain("orange and red");
  });
});
