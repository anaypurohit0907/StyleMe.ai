import { describe, expect, it } from "vitest";
import { evaluatePack, loadPack } from "../../../ml/scripts/hard_case_eval";

/**
 * T-170 — the persistent oracle hard-case pack is wired into the engine test
 * suite so every rule/perception change is checked against the historical
 * judge misses (batch-01..04 + T-181 batch-5 emb rows) + accepted soft edges.
 */
describe("T-170 oracle hard-case pack", () => {
  const pack = loadPack();

  it("contains ≥30 annotated cases across all five batches with valid failure classes", () => {
    expect(pack.cases.length).toBeGreaterThanOrEqual(30);
    const batches = new Set(pack.cases.map((c) => c.batch));
    for (const b of [1, 2, 3, 4, 5]) expect(batches.has(b)).toBe(true);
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

  it("T-261: counts block matches the live cases (T-257 staleness guard)", () => {
    const counts = pack.counts as {
      total: number;
      byClass: Record<string, number>;
      byVerdict: Record<string, number>;
    };
    expect(counts, "pack.json must carry a counts block").toBeDefined();
    expect(counts.total).toBe(pack.cases.length);
    expect(Object.values(counts.byClass).reduce((a, b) => a + b, 0)).toBe(pack.cases.length);
    expect(Object.values(counts.byVerdict).reduce((a, b) => a + b, 0)).toBe(pack.cases.length);
    const actualClass = new Map<string, number>();
    for (const c of pack.cases) actualClass.set(c.failureClass, (actualClass.get(c.failureClass) ?? 0) + 1);
    for (const [cls, n] of actualClass) expect(counts.byClass[cls], cls).toBe(n);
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

  it("T-181: embedding-gated rows observe the pair and register heads in composition", () => {
    // The only battery that exercises embeddings at all — a pair-head
    // retrain (T-141-style swap) or registerScale tune reorders these
    // numbers and FAILS here if the composed semantics drift.
    const res = evaluatePack().results.filter((r) => r.id.startsWith("emb-"));
    expect(res.map((r) => r.id).sort()).toEqual([
      "emb-coh-clean",
      "emb-coh-fire",
      "emb-reg-clean",
      "emb-reg-fire",
    ]);
    expect(res.every((r) => r.passed)).toBe(true);
    // Hard numeric observations, not just pass/fail:
    const fire = res.find((r) => r.id === "emb-coh-fire")!;
    expect(fire.coherenceAdjust).toBeLessThanOrEqual(-0.05);
    expect(fire.coherenceAdjust).toBeGreaterThanOrEqual(-0.2 - 0.05); // bounded by the ±0.2 adjustment window
    const clean = res.find((r) => r.id === "emb-coh-clean")!;
    expect(clean.coherenceAdjust).toBeGreaterThanOrEqual(-0.05);
    const reg = res.find((r) => r.id === "emb-reg-fire")!;
    expect(reg.registerPenalty).toBeGreaterThanOrEqual(0.05);
    // E-W2 pin: the SAME case also carries the heat-formality penalty —
    // the composed stack is now a recorded number for the cap-vs-suspenders
    // ruling instead of an invisible interaction.
    expect(reg.detail).toContain("composed=");
    const regClean = res.find((r) => r.id === "emb-reg-clean")!;
    expect(regClean.registerPenalty).toBe(0);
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
