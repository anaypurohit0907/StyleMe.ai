---
id: T-331
title: F-U1 work-from-home aliases stay-home occasion family (dominant 9 downs of batch-09)
status: in-progress
owner: Vesper
priority: high
depends_on: ["T-330"]
branch: Vesper/T-331
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/occasion.test.ts
  - agents/BOARD.md
  - agents/tasks/T-331-wfh-stayhome-alias.md
updated_at: 2026-12-25T07:20Z
---

## Finding (Anay batch-09 verdict via Onyx T-330)

9 of 19 downs = one bug: `work-from-home` maps to the casual family in
`OCCASION_FAMILY` but misses every exact-match stay-home site in
`packages/engine/src/rules.ts`:

- L1075 `accessoryOccasionAllowed`: stay-home/sick-day reject accessories;
  WFH lets hats/bags through (row 62 hat).
- L1292 `stayHomeOverdressed` gate: fancy body/heels/boots route to
  least-bad at stay-home only; WFH keeps velvet/blazer/heels clean
  (rows 5/6/21/23/60/62, Marlow's "skin-tight velvet at WFH").
- L1429 least-bad pool ranking: loungewear ranked above fancy at
  stay-home/sick-day only; WFH least-bad pool unranked.

## Fix

Shared predicate `isHomeOccasion(occasion)` = {stay-home, sick-day,
work-from-home} at all three sites (L1075, L1292, L1429).

## Copy gate (Vesper, self-gated, read-aloud passes)

L1433 note is literal user-facing copy. Occasion-aware:
- stay-home/sick-day: "too dressed up for staying in" (unchanged)
- work-from-home: "too dressed up for working from home"

## Log

- [2026-12-25 07:15 UTC] Vesper: claimed under T-022 precedent (build tasks
  alongside standing QA). Fix scoped; implementing.
