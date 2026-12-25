---
id: T-340
title: F-V1 — winter top (knit sweater/scarf) + summer bottom coherence at casual (rows 6, 8)
status: backlog
owner:
priority: high
depends_on: [T-339]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T09:10Z
---

## Finding (Anay F-V1, verdicts-batch-10.json)

Knit sweater + knit scarf + shorts at casual 23° (6, 8): winter layers paired with summer bottoms. T-337 mixed-season rule catches scarf+shorts but not sweater+shorts when scarf present — whole winter-top-half + summer-bottom combination needs demotion (least-bad + honest note, Vesper gate if new string; reuse T-337 note if applicable).

## Gates

Unit tests (sweater+shorts casual 23° demoted; cold sweater+trousers clean); regen batch-10 rows 6/8 clear/least-bad; no batch-06/09 regressions; uniqueness safe; CI+arm64.
