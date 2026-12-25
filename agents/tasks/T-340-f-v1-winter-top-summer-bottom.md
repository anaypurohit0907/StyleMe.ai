---
id: T-340
title: F-V1 — winter top (knit sweater/scarf) + summer bottom coherence at casual (rows 6, 8)
status: in-progress
owner: Yves
priority: high
depends_on: [T-339]
branch: Yves/T-340
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T09:25Z
---

## Finding (Anay F-V1, verdicts-batch-10.json)

Knit sweater + knit scarf + shorts at casual 23° (6, 8): winter layers paired with summer bottoms. T-337 mixed-season rule catches scarf+shorts but not sweater+shorts when scarf present — whole winter-top-half + summer-bottom combination needs demotion (least-bad + honest note, Vesper gate if new string; reuse T-337 note if applicable).

## Gates

Unit tests (sweater+shorts casual 23° demoted; cold sweater+trousers clean); regen batch-10 rows 6/8 clear/least-bad; no batch-06/09 regressions; uniqueness safe; CI+arm64.
- [2026-12-25 09:25 UTC] claimed (Yves — Onyx wave-10 assignment). Plan: `mixedSeasonWinterTopSummerBottom` gate scoped to casual family, temp 20–25°: confident knit/wool top (or sweater subtype) + shorts subtype or linen/chiffon bottom → fail preferred → least-bad; penalty + note "a sweater with shorts mixes seasons" (Vesper gate); cold sweater+trousers clean; tests rows 6/8 + boundaries; regen batch-10.
