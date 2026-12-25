---
id: T-359
title: F-Y2 Mega Active — unmarked date 24° sweater+shorts+sandals (row 70) should be least-bad
status: done
owner: Vesper
priority: medium
depends_on: [T-347]
branch:
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T17:20Z
---

## Finding (Anay F-Y2, verdicts-mega-pack.json)

Mega Active row 70 date 24°: grey knit sweater + black shorts + tan sandals + canvas bag — should be tagged `· least-bad`. Least-bad tagging gap: mixed-season sweater + shorts at date 24°.

## Ask

Ensure the T-340/T-349 season-mix rule also marks mixed-season sweater+shorts at date 24° as least-bad (or fails preferred). Check interaction with T-351 hard-gate.

## Gates

Test row 70 least-bad / fail preferred; coherent warm-date outfits clean; CI+arm64.
- [2026-12-25 17:12 UTC] claimed (Vesper — gate owner, small additive). Plan: route date-24° knit-sweater+shorts to least-bad via the existing season-mix rule (T-340/T-337 family), verify row 70 + regen/mega rows, tests + CI.
- [2026-12-25 17:35 UTC] implemented — PR #235 (`Vesper/T-359`): `date` joins the season-mix band (20-25°); row-70 shape now least-bad with existing note 'a sweater with shorts mixes seasons'; coffee/brunch/day-out untouched. 4 new tests (t359) + t340 updated (25 targeted PASS), t337+t300 13 PASS, engine tsc clean. No new copy.
- [2026-12-25 17:35 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #235 merged `5c5f56a2` (no new copy; lead diff reviewed; arm64 11m25s + CI PASS): date joins season-mix 20–25° band (T-340 scope) — sweater+shorts at date 24° → least-bad with existing note; coffee/brunch/day-out untouched. **done.**
