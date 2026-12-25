---
id: T-359
title: F-Y2 Mega Active — unmarked date 24° sweater+shorts+sandals (row 70) should be least-bad
status: backlog
owner:
priority: medium
depends_on: [T-347]
branch:
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T17:05Z
---

## Finding (Anay F-Y2, verdicts-mega-pack.json)

Mega Active row 70 date 24°: grey knit sweater + black shorts + tan sandals + canvas bag — should be tagged `· least-bad`. Least-bad tagging gap: mixed-season sweater + shorts at date 24°.

## Ask

Ensure the T-340/T-349 season-mix rule also marks mixed-season sweater+shorts at date 24° as least-bad (or fails preferred). Check interaction with T-351 hard-gate.

## Gates

Test row 70 least-bad / fail preferred; coherent warm-date outfits clean; CI+arm64.
