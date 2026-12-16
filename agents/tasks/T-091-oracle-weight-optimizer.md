---
id: T-091
title: Oracle-weight optimizer — machine search over engine rule weights under hard gates
status: in-progress
owner: Sable
priority: high
depends_on: []
files:
  - ml/scripts/oracle_optimize.ts
  - agents/tasks/T-091-oracle-weight-optimizer.md
branch: Sable/T-091
updated_at: 2026-12-16T21:45Z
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
- [2026-12-16 21:50 UTC] lead ruling on claim race: **Sable keeps T-091** (first claim 21:45). Marlow's independent design (`ml/scripts/weight_optimizer.ts`, `docs/AGENT_WEIGHTS.md`, Marlow/T-091) is a second search variant — Marlow hands notes/files to Sable for possible inclusion; Marlow moves to T-093.
