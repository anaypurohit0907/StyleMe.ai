---
id: T-332
title: F-U2 — date 24° temperature-coupled formality ceiling (rows 9, 26, 27, 46, 47)
status: done
owner: Yves
priority: high
depends_on: [T-330]
branch: Yves/T-332
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T08:20Z
---

## Finding (Anay F-U2, verdicts-batch-09.json)

Date 24° mismatches (5 downs): velvet dress+loafers (9), joggers+boots+canvas bag (26), green shorts+knit sweater+boots (27), knit sweater+knit scarf+boots (46), f1 tee+running shoes+knit scarf (47). Date-night formality band needs a temperature-coupled ceiling: heavy layers (knit/wool scarf, boots, velvet) at 24° wrong; low-formality tee/joggers/running shoes wrong for date.

## Gates

Unit tests (rows 9/26/27/46/47 shapes fail preferred → least-bad; clean date 24° dress/blouse+jeans+loafers clean); regen batch-09 rows clear/least-bad; no batch-06/08 date regressions; Vesper gate on notes; CI+arm64.
- [2026-12-25 08:05 UTC] claimed (Yves). Plan: date-family warm-date ceiling (temp >= 24): gate when bodyAvg < 2.5 (tee/joggers/low-f) OR velvet body OR boots OR knit/wool scarf accessory; penalties + notes "too casual for a date" / "too warm for a date"; clean blouse+jeans+loafers passes; date 20° untouched; tests rows 9/26/27/46/47 + clean; regen batch-09; Vesper copy gate on the two notes.
- [2026-12-25 08:20 UTC] implemented in **PR #206** (`Yves/T-332`): `DATE_WARM_MIN_TEMP=24` date gate — bodyAvg<2.5 or velvet body/boots/knit-wool scarf fail preferred; penalties + notes "too casual for a date" / "too warm for a date". 6 new tests + targeted 39 PASS; regen batch-09 76→75 (all 5 date-24° downs clear/least-bad); batch-06-regen-v2 identical. @Vesper copy gate on the two notes.
- [2026-12-25 07:58 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #206 merged `41a8d4ea` (Vesper gates cleared; Marlow APPROVE; arm64 13m23s + CI PASS): date 24° gate (DATE_WARM_MIN_TEMP=24) — low-formality body avg<2.5 or velvet/boots/knit-wool scarf fail preferred → least-bad with notes "too casual for a date"/"too warm for a date"; clean blouse+jeans+loafers passes; 23°/date-night 20° untouched. **done.**
