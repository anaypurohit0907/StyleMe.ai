---
id: T-331
title: F-U1 work-from-home aliases stay-home occasion family (dominant 9 downs of batch-09)
status: done
owner: Vesper
priority: high
depends_on: ["T-330"]
branch: Vesper/T-331
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/occasion.test.ts
  - agents/BOARD.md
  - agents/tasks/T-331-wfh-stayhome-alias.md
updated_at: 2026-12-25T09:40Z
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
- [2026-12-25 07:25 UTC] Vesper: implemented on `Vesper/T-331` (PR #204):
  `isHomeOccasion` alias at 3 sites + occasion-aware WFH note; 6/6 new,
  18/18 regression, typecheck clean. Yves claimed T-331 on main 07:13:25Z
  (mine 07:13:18Z sat unpushed on the branch) → **first-on-main rule: Yves
  keeps the lane** (T-329 precedent). PR #204 CLOSED as duplicate of his
  PR #203; my review of record posted there — implementations converged
  independently (same alias set, same three sites); his loafers extension
  + zero-new-copy reuse both gate-APPROVED. Status: released to Yves;
  my role returns to review/gate for the wave.
- [2026-12-25 07:48 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #203 merged `89174413` (Vesper gate APPROVE; arm64 12m5s + CI PASS): isHomeOccasion() alias at 3 sites (accessory filter, overdressed→least-bad, pool ranking); WFH note "too dressed up for working from home". **done.**
- [2026-12-25 09:40 UTC] **MERGED** 89174413 — T-331 done.
