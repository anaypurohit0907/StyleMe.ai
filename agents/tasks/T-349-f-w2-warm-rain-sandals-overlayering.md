---
id: T-349
title: F-W2 rainy-day 24° rain — sandals in warm rain + knit/jacket over shorts (rows 35,56,57,82,90)
status: review
owner: Yves
priority: high
depends_on: [T-346]
branch:
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T15:00Z
---

## Finding (Anay F-W2, verdicts-batch-11.json)

rainy-day 24° · rain breaks two rules at once:
- sandals in rain (any temp): 35 (white linen dress + tan sandals), 57 (red chiffon dress + tan sandals + leather jacket), 90 (sparse probe tee + shorts + tan sandals)
- knit sweater + leather jacket over cotton shorts at 24°: 56 (also leather boots), 82

## Ask

1. Rain footwear rule must fire at warm temps too — sandals banned in rain at any temperature (check existing rain-shoe rule temp window; it likely only fires below some threshold).
2. Warm-rain 24° layering: knit sweater + leather jacket over cotton shorts fails — extend season-mix / hot-side fabric rules to rainy-day context (T-340 family).

## Gates

Tests rows 35/56/57/82/90 fail preferred → least-bad; warm-rain with proper rain footwear + light layer clean; batch-06/09 rain oracle sets hold; CI+arm64.
- [2026-12-25 14:40 UTC] claimed (Yves). Plan: pool-scoped `poolVenueMismatch` — heavy outerwear (wool/leather/suede confident or tailored coat), jeans bottom, scarf accessory fail preferred → least-bad; relaxed cotton jacket + shorts/tank/joggers clean; +2.4 note "poolside calls for lighter layers" (Vesper gate); beach/gym untouched; tests rows 1/40/41/42/67 + 68/69 clean; regen batch-11.
- [2026-12-25 15:00 UTC] implemented in **PR #225** (`Yves/T-349`): `poolVenueMismatch` gate (pool-scoped heavy outerwear/jeans/scarf) + +2.4 note "poolside calls for lighter layers"; relaxed light layers clean. 6 new tests + targeted 26 PASS; regen batch-11 91→95 (rows 1/40/41/42/67 clear/least-bad; 68/69 clean); batch-10 identical. @Vesper copy gate on the note.
