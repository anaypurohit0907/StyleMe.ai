---
id: T-360
title: F-Y3 Mega Coastal — rainy-day 10° rain no outerwear (109) + borderlines 92,99,119,120,141,153
status: in-progress
owner: Yves
priority: high
depends_on: [T-347]
branch: Yves/T-360
branch:
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T17:35Z
---

## Finding (Anay F-Y3, verdicts-mega-pack.json)

Mega Coastal row 109 rainy-day 10° · rain: cream knit sweater + pink cotton skirt + brown boot + hat with NO jacket at 10° rain. Same milder missing-outerwear pattern in borderlines 92, 99, 119, 120, 141, 153.

## Ask

Missing-outerwear gate at rainy-day 10° rain (check why it didn't fire — likely warm-rain scoping from T-349 or 5-9° window from T-341 boundary). Ensure 10° rain requires an outerwear layer; audit borderlines for the same gap.

## Gates

Test row 109 fails preferred → least-bad; rainy-day 10° with coat/jacket clean; batch-06/09/11 rain oracle sets hold; CI+arm64.
- [2026-12-25 17:35 UTC] claimed (Yves). Plan: audit `rainMissingOuterwear` / T-322 cool-rain 10-20° gate why Mega Coastal row 109 rainy-day 10° rain (knit+skirt+boot+hat, no outerwear) passed preferred; fix gate boundary/scope (rainy-day 10° must require an outerwear layer) without regressing batch-06/09/11 rain oracle rows; tests row 109 + coat/jacket clean; regen mega/batch-12/11; Vesper gate on any note; PR next.
