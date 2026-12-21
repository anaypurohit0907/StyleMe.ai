import { describe, expect, it } from "vitest";
import { evaluatePack, loadPack } from "../../../ml/scripts/hard_case_eval";

/**
 * T-170 — the persistent oracle hard-case pack is wired into the engine test
 * suite so every rule/perception change is checked against the historical
 * judge misses (batch-01..04) + accepted soft edges.
 */
describe("T-170 oracle hard-case pack", () => {
  const pack = loadPack();

  it("contains ≥30 annotated cases across all four batches with valid failure classes", () => {
    expect(pack.cases.length).toBeGreaterThanOrEqual(30);
    const batches = new Set(pack.cases.map((c) => c.batch));
    for (const b of [1, 2, 3, 4]) expect(batches.has(b)).toBe(true);
    for (const c of pack.cases) {
      expect(c.failureClass.length, c.id).toBeGreaterThan(0);
      expect(["block", "penalize", "soft-edge", "correction"]).toContain(c.expectation);
      expect(c.descriptor.length, c.id).toBeGreaterThan(0);
      if (c.kind === "outfit") {
        expect(c.pieces.length, c.id).toBeGreaterThanOrEqual(2);
        expect(["down", "borderline"]).toContain(c.verdict);
        expect(c.sources.length, c.id).toBeGreaterThan(0);
      }
    }
  });

  it("has real coverage of the hard failure classes (not just one bucket)", () => {
    const classes = new Set(pack.cases.map((c) => c.failureClass));
    for (const cls of [
      "heat-formality",
      "color-clash",
      "occasion-underdressed",
      "occasion-overdressed",
      "party-underdressed",
      "shoe-body-gap",
    ]) {
      expect(classes.has(cls), cls).toBe(true);
    }
  });

  it("every case passes its engine expectation on current main", () => {
    const { results, failed } = evaluatePack();
    expect(results.length).toBe(pack.cases.length);
    expect(
      failed.map((f) => `${f.id}[${f.failureClass}/${f.expectation}]: ${f.detail}`),
    ).toEqual([]);
  });

  it("guards the batch-03 gym-18° regression class that batch-01/02 tests missed", () => {
    for (const id of ["b3-13", "b3-56", "b3-57"]) {
      const c = pack.cases.find((x) => x.id === id);
      expect(c, id).toBeDefined();
      expect(c!.failureClass).toBe("heat-formality");
      expect(c!.expectation).toBe("penalize");
    }
    const res = evaluatePack().results.filter((r) => ["b3-13", "b3-56", "b3-57"].includes(r.id));
    expect(res.every((r) => r.passed)).toBe(true);
    // These must carry a numeric penalty, not just a band-gate fallback.
    for (const r of res) {
      expect(r.heatPenalty + r.tastePenalty, r.id).toBeGreaterThanOrEqual(0.5);
    }
  });
});
