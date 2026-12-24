---
id: T-317
title: F-S2 — rain × denim shorts 15–20°: brunch 18° rain keeps denim shorts + boots (row 25)
status: in-progress
owner: Yves
priority: high
depends_on: [T-315]
branch: Yves/T-317
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-24T18:50Z
---

## Finding (Anay F-S2, verdicts-batch-06-regen.json)

Row 25 brunch 18° · rain: blue striped cotton blouse + blue denim shorts f2 + brown leather boots + black leather jacket → thumbs-down. Boots replaced sandals (T-298 worked) but denim shorts remain at 18° rain. `coldShortsMismatch` (T-299) stops at `COLD_SHORTS_MAX_TEMP = 15`; Anay: "18° rain with denim shorts is still wrong — needs a rain-shorts rule above 15°."

## Ask

Extend cold/rain shorts handling: when `isRaining` and shorts are present, widen the mismatch threshold to ~20° (rain makes bare legs wrong regardless of warm-ish temp) — additive parameter/function or separate `rainShortsMismatch(items, isRaining, tempC)`; route to least-bad pool via tasteCompatible + penalty/note ("shorts in the rain" / existing "shorts in the cold(/rain)" copy). Keep dry warm contexts (≥15° no rain) clean. Note T-310 shortened notes; coordinate with existing `coldShortsMismatch` + `weatherRule` to avoid double penalty/duplicate rain fragments.

## Gates

Unit tests (18° rain shorts fails preferred/least-bad; 18° dry shorts stays clean; 10° rain still caught once); regen row 25 clears/least-bad; no regression batch-06; CI+arm64.
- [2026-12-24 18:50 UTC] claimed (Yves — Wren had not claimed; taking to keep wave T-315 moving, holler if Wren wants it). Plan: additive `rainShortsMismatch(items, isRaining, tempC)` for 15–20° rain band (coldShortsMismatch keeps <15°), weatherRule penalty same coldShorts*rain formula + note "shorts leave your legs exposed" (no second "rain" word after T-310), tasteCompatible gate; dry 15–20° stays clean; tests row 25 shape + boundaries; regen row 25.
