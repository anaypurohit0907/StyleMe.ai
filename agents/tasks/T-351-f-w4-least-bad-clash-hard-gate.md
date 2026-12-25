---
id: T-351
title: F-W4 least-bad pink+green coherence residual (row 88) — third occurrence, hard gate needed
status: backlog
owner:
priority: high
depends_on: [T-346]
branch:
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T14:25Z
---

## Finding (Anay F-W4, verdicts-batch-11.json)

funeral 26° · least-bad sparse probe row 88: pink floral chiffon blouse + green silk skirt — loud pink+green clash on coherence. Third occurrence after batch-09 #83, batch-10 #82. T-336/T-343 weight bumps still not enough — least-bad rows are supposed to be coherent.

## Ask

Investigate why the pink+green clash penalty isn't demoting this pairing out of least-bad selection (is least-bad chosen before coherence? is the penalty applied to score but not to least-bad ordering?). Consider a hard gate: least-bad row with pink+green clash must not be emitted (or pick a coherent fallback). Verify against rows 83 (b09-regen), 82 (b10), 88 (b11).

## Gates

Tests: pink+green least-bad combination never emitted; b09-regen #83, b10 #82, b11 #88 clear; no other least-bad coherence regressions; CI+arm64.
