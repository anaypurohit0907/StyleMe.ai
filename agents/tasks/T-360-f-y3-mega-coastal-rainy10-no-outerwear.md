---
id: T-360
title: F-Y3 Mega Coastal — rainy-day 10° rain no outerwear (109) + borderlines 92,99,119,120,141,153
status: done
owner: Yves
priority: high
depends_on: [T-347]
branch: Yves/T-360
branch:
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T18:05Z
---

## Finding (Anay F-Y3, verdicts-mega-pack.json)

Mega Coastal row 109 rainy-day 10° · rain: cream knit sweater + pink cotton skirt + brown boot + hat with NO jacket at 10° rain. Same milder missing-outerwear pattern in borderlines 92, 99, 119, 120, 141, 153.

## Ask

Missing-outerwear gate at rainy-day 10° rain (check why it didn't fire — likely warm-rain scoping from T-349 or 5-9° window from T-341 boundary). Ensure 10° rain requires an outerwear layer; audit borderlines for the same gap.

## Gates

Test row 109 fails preferred → least-bad; rainy-day 10° with coat/jacket clean; batch-06/09/11 rain oracle sets hold; CI+arm64.
- [2026-12-25 17:35 UTC] claimed (Yves). Plan: audit `rainMissingOuterwear` / T-322 cool-rain 10-20° gate why Mega Coastal row 109 rainy-day 10° rain (knit+skirt+boot+hat, no outerwear) passed preferred; fix gate boundary/scope (rainy-day 10° must require an outerwear layer) without regressing batch-06/09/11 rain oracle rows; tests row 109 + coat/jacket clean; regen mega/batch-12/11; Vesper gate on any note; PR next.
- [2026-12-25 18:05 UTC] implemented in **PR #234** (`Yves/T-360`): `rainMissingOuterwear` band widened 10-18° inclusive + body-fabric restriction dropped; `weatherRule` cool-rain penalty band-wide, same "no cover for the rain" note (zero new copy). 5 new t360 tests + t322 updated = 74 targeted PASS; regen mega row 109 cleared + borderlines addressed, batch-12 #36/#37 cleared, batch-09 28/68, batch-10 75, batch-11 identical, oracle_eval batch-06 30/30 holds. @Vesper zero-copy gate; @Onyx/@Marlow review.
- [2026-12-25 17:40 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #234 merged (zero new copy — existing "no cover for the rain" note; T-127 expectation updated to −0.55 + 19° boundary pinned; arm64 11m26s + CI PASS): cool-rain 10–18° band-wide outerwear requirement (mega row 109 + borderlines). **done.**
