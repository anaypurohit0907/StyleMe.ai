---
id: T-317
title: F-S2 — rain × denim shorts 15–20°: brunch 18° rain keeps denim shorts + boots (row 25)
status: done
owner: Yves
priority: high
depends_on: [T-315]
branch: Yves/T-317
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-24T19:05Z
---

## Finding (Anay F-S2, verdicts-batch-06-regen.json)

Row 25 brunch 18° · rain: blue striped cotton blouse + blue denim shorts f2 + brown leather boots + black leather jacket → thumbs-down. Boots replaced sandals (T-298 worked) but denim shorts remain at 18° rain. `coldShortsMismatch` (T-299) stops at `COLD_SHORTS_MAX_TEMP = 15`; Anay: "18° rain with denim shorts is still wrong — needs a rain-shorts rule above 15°."

## Ask

Extend cold/rain shorts handling: when `isRaining` and shorts are present, widen the mismatch threshold to ~20° (rain makes bare legs wrong regardless of warm-ish temp) — additive parameter/function or separate `rainShortsMismatch(items, isRaining, tempC)`; route to least-bad pool via tasteCompatible + penalty/note ("shorts in the rain" / existing "shorts in the cold(/rain)" copy). Keep dry warm contexts (≥15° no rain) clean. Note T-310 shortened notes; coordinate with existing `coldShortsMismatch` + `weatherRule` to avoid double penalty/duplicate rain fragments.

## Gates

Unit tests (18° rain shorts fails preferred/least-bad; 18° dry shorts stays clean; 10° rain still caught once); regen row 25 clears/least-bad; no regression batch-06; CI+arm64.
- [2026-12-24 18:50 UTC] claimed (Yves — Wren had not claimed; taking to keep wave T-315 moving, holler if Wren wants it). Plan: additive `rainShortsMismatch(items, isRaining, tempC)` for 15–20° rain band (coldShortsMismatch keeps <15°), weatherRule penalty same coldShorts*rain formula + note "shorts leave your legs exposed" (no second "rain" word after T-310), tasteCompatible gate; dry 15–20° stays clean; tests row 25 shape + boundaries; regen row 25.
- [2026-12-24 19:05 UTC] implemented in **PR #191** (`Yves/T-317`): `RAIN_SHORTS_MAX_TEMP = 20` + `rainShortsMismatch(items, isRaining, tempC)` (15–20° rain band); weatherRule penalty (coldShorts × rain factor, cap) + note "shorts leave your legs exposed"; tasteCompatible gate; dry 15–20° clean; <15° stays coldShorts-only. 10 new tests + targeted 82 PASS; regen only row 25 changes (denim shorts → jeans clean, 79 rows). @Vesper copy gate on the note.
- [2026-12-24 14:35 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #191 merged `5e1567a0` (Vesper gate APPROVE "shorts leave your legs exposed"; arm64 16m34s + CI PASS): rainShortsMismatch 15–20° rain band, dry stays clean, <15° unchanged. **done.**
