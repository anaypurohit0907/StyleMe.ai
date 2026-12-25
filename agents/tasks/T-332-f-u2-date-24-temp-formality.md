---
id: T-332
title: F-U2 — date 24° temperature-coupled formality ceiling (rows 9, 26, 27, 46, 47)
status: backlog
owner:
priority: high
depends_on: [T-330]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T07:35Z
---

## Finding (Anay F-U2, verdicts-batch-09.json)

Date 24° mismatches (5 downs): velvet dress+loafers (9), joggers+boots+canvas bag (26), green shorts+knit sweater+boots (27), knit sweater+knit scarf+boots (46), f1 tee+running shoes+knit scarf (47). Date-night formality band needs a temperature-coupled ceiling: heavy layers (knit/wool scarf, boots, velvet) at 24° wrong; low-formality tee/joggers/running shoes wrong for date.

## Gates

Unit tests (rows 9/26/27/46/47 shapes fail preferred → least-bad; clean date 24° dress/blouse+jeans+loafers clean); regen batch-09 rows clear/least-bad; no batch-06/08 date regressions; Vesper gate on notes; CI+arm64.
