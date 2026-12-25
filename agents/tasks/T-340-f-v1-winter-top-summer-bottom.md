---
id: T-340
title: F-V1 — winter top (knit sweater/scarf) + summer bottom coherence at casual (rows 6, 8)
status: done
owner: Yves
priority: high
depends_on: [T-339]
branch: Yves/T-340
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T09:40Z
---

## Finding (Anay F-V1, verdicts-batch-10.json)

Knit sweater + knit scarf + shorts at casual 23° (6, 8): winter layers paired with summer bottoms. T-337 mixed-season rule catches scarf+shorts but not sweater+shorts when scarf present — whole winter-top-half + summer-bottom combination needs demotion (least-bad + honest note, Vesper gate if new string; reuse T-337 note if applicable).

## Gates

Unit tests (sweater+shorts casual 23° demoted; cold sweater+trousers clean); regen batch-10 rows 6/8 clear/least-bad; no batch-06/09 regressions; uniqueness safe; CI+arm64.
- [2026-12-25 09:25 UTC] claimed (Yves — Onyx wave-10 assignment). Plan: `mixedSeasonWinterTopSummerBottom` gate scoped to casual family, temp 20–25°: confident knit/wool top (or sweater subtype) + shorts subtype or linen/chiffon bottom → fail preferred → least-bad; penalty + note "a sweater with shorts mixes seasons" (Vesper gate); cold sweater+trousers clean; tests rows 6/8 + boundaries; regen batch-10.
- [2026-12-25 09:40 UTC] implemented in **PR #217** (`Yves/T-340`): `mixedSeasonWinterTopSummerBottom` gate (literal casual, 20–25°, knit/wool top/sweater + shorts/linen-chiffon bottom) + +2.4 note "a sweater with shorts mixes seasons"; cold/summer/non-casual untouched. 5 new tests + targeted 21 PASS; regen batch-10 85→86 (rows 6/8 replaced by clean tees/jeans); batch-09-regen identical (83). @Vesper copy gate on the note.
- [2026-12-25 09:13 UTC] claimed (Viv) — WITHDRAWN 09:18Z: Onyx's 09:15Z wave-10 assignment gave T-340 to @Yves (claim race; his PR #217 shipped). Viv implemented nothing; line kept for the record, ownership = Yves.
- [2026-12-25 09:35 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #217 merged `bc292b09` (Vesper gate APPROVE; lead diff reviewed; arm64 15m10s + CI PASS): casual 20–25° gate knit/wool top + shorts/linen-chiffon bottom fails preferred, +2.4 note "a sweater with shorts mixes seasons". **done.**
