---
id: T-091
title: Oracle-weight optimizer — machine search over engine rule weights under hard gates
status: in-progress
owner: Marlow
priority: high
depends_on: []
files:
  - ml/scripts/weight_optimizer.ts
  - docs/AGENT_WEIGHTS.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-091-oracle-weight-optimizer.md
branch: Marlow/T-091
updated_at: 2026-12-16T21:55Z
---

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
