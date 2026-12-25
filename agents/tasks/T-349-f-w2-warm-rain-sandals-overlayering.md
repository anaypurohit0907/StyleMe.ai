---
id: T-349
title: F-W2 rainy-day 24° rain — sandals in warm rain + knit/jacket over shorts (rows 35,56,57,82,90)
status: in-progress
owner: Yves
priority: high
depends_on: [T-346]
branch:
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T14:40Z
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
