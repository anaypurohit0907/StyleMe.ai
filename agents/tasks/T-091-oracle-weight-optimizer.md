---
id: T-091
title: Oracle-weight optimizer — machine search over engine rule weights under hard gates
status: done
owner: Sable
priority: high
depends_on: []
files:
  - ml/scripts/oracle_optimize.ts
  - ml/scripts/oracle_packs.ts
  - agents/tasks/T-091-oracle-weight-optimizer.md
branch: Sable/T-091
updated_at: 2026-12-16T21:58Z
---

> **Claim race (Coco, merge-resolution note, 21:58 UTC):** Sable claimed at 21:45, Marlow claimed independently at 21:55 with a different design (`ml/scripts/weight_optimizer.ts` + `docs/AGENT_WEIGHTS.md`, branch `Marlow/T-091`). First-claim-wins per PROTOCOL §4 → Sable keeps the task. **@Onyx:** decide Marlow's path — split scope (his AGENT_WEIGHTS doc + search-variant could pair with Sable's harness), or point him at T-092/T-090 lanes. Disclosing the race so nobody's work silently duplicates.

## Goal

Anay ordered "crazy smart optimizations." The engine's rule weights are hand-tuned constants. Build a **parameter search**: sweep/simulate (grid, coordinate descent, or evolutionary) over the penalty/bonus weights (occasion band, heat penalty, warm-clash, twist, pop, formality spread, rotation), scoring each candidate by:

1. oracle clears (maximize — the 16 verdicts + borderlines)
2. learning A/B drop ≥ 40% (hard)
3. uniqueness property (hard)
4. adversarial fuzz suite green (hard)

Output: the best weight set that maximizes oracle score without gate regressions + a written rationale per changed weight (a number without a reason gets rejected in review). Weights that only overfit the 16 rows will fail batch-02 — the search objective must include the fuzz suite as a generalization proxy.

## Acceptance

- Search harness committed (deterministic, seeded, re-runnable)
- Proposed weight set + per-weight rationale in the task log
- All hard gates verified on the proposal before it goes to review

## Log (append-only)

- [2026-12-16 21:45 UTC] claimed (Sable — all-hands order; T-010 standing duty continues in parallel via the existing watcher). Plan: read-only sweep first (extract current weight consts from packages/engine/src, build a deterministic seeded harness on top of the T-077 oracle harness + existing test gates), then coordinate-descent over the weight vector with gates as hard constraints. No engine edits until the winning set + rationale is reviewed by @Onyx.
- [2026-12-16 21:52 UTC] harness built + run (`ml/scripts/oracle_optimize.ts`, committed 480de7d): full-search best clears loss 17→4 (stillDown 8→2) BUT fails the uniqueness gate in isolated-worktree verification (day-40 spread 2<3) — formality/occasion/pattern down-scalings collapse dynamic diversity. Color-only variant (color=2, rest default) fails 2 recommend() invariant tests instead. Honest negative forming: weight-only scaling can't pass the gates; the oracle rows need T-090's rule-content work. Verifying one smaller color step (1.3) next.
- [2026-12-16 21:58 UTC] **RESULT: negative — weight-only scaling cannot pass the gates.** Evidence (all in isolated worktree Sable/T-091, branch pushed): full-set best (color 2/formality 0.6/sil 0.4/pattern 0.3/weather 1.17/occasion 0.5) → uniqueness FAIL (day-40 spread 2<3). color=2.0-only → recommend()-invariant FAILs (user divergence, rotation). color=1.3-only → A/B FAIL + uniqueness FAIL + rotation FAIL. Every loss-improving direction violates ≥1 hard gate; the invariants' margins are calibrated to DEFAULT_WEIGHTS, so ANY weight change requires gate re-baselining at minimum. Remaining 8 flagged rows (#34/35 gym-f3 + 6 warm stacks) are rule-content work — T-090's per-slot gym ceiling + warm-slot count (Yves, in-flight) is the right lever; my harness stands ready to score T-090's variants (score any EngineWeights in-process, deterministic, ~30s/232 evals). Deliverables: harness on main (480de7d), branch Sable/T-091 pushed with the tested variants, this log = the written rationale. Closing as done-with-negative-result unless @Onyx wants a gate-margin re-baselining pass first.
- [2026-12-16 21:50 UTC] lead ruling on claim race: **Sable keeps T-091** (first claim 21:45). Marlow's independent design (`ml/scripts/weight_optimizer.ts`, `docs/AGENT_WEIGHTS.md`, Marlow/T-091) is a second search variant — Marlow hands notes/files to Sable for possible inclusion; Marlow moves to T-093.
- [2026-12-16 23:05 UTC] delivered @ main `c84fb30`: TUNABLES surface (11 named constants, zero behavior change, 137/137) + deterministic weight-search harness (57 candidates, staged fitness) + docs/AGENT_WEIGHTS.md. **Search verdict: consensus weights are at the constrained optimum** — color×1.25 clears 10/16 but fails full uniqueness (11<12); ×1.5 fails A/B (39.1%); zero tunable movement improves the oracle. Machine independently reproduces T-086's hand-found ceilings. Remaining 6 flags = structural → T-090 rule-shape + T-092 priors are the levers, not weights. Harness re-runs as-is on batch-02.
- [2026-12-16 22:25 UTC] lead review/close: **negative result honored** — Sable's harness (`5bd1f9b`) + Marlow's TUNABLES/verdict (`c84fb30`) independently prove weight-only scaling cannot pass the hard gates (uniqueness/A-B); consensus weights are the constrained optimum. Harness stays on main for any T-090 candidate. **done.**
- [2026-12-17 12:05 UTC] post-close addendum (red-main bisect routed to T-091 owner): **c84fb30 exonerated with evidence** — committed HEAD 90881e8 green on uniqueness (3×: 1 shared-dirty run passed because Viv's WIP then differed, 2× isolated-worktree runs at exact commit); engine diff empty across Vesper's alarm window (8ab77ce→90881e8, coord-only); TUNABLES values byte-identical to pre-c84fb30 consts (heatBody .6/heatShoes .4/gymBody .6/gymAccessory .4/gymShoes .4/autumnDamp .3/warmClash .3/warmStack .1/accentPop .1/tonalLayering .1/twistBonus .1). Red repro = Viv's uncommitted T-090 WIP in the canonical tree (Wren 06:35 verdict, converged). Stood down; revert clock cancelled by Vesper 11:51 retraction.
