---
id: T-356
title: F-X1 date 16° rain — unmarked athleisure + no outerwear (rows 36,37)
status: review
owner: Marlow
pull: https://github.com/anaypurohit0907/StyleMe.ai/pull/237
priority: high
depends_on: [T-354]
branch:
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25 17:28 UTC
---

## Finding (Anay F-X1, verdicts-batch-12.json)

date 16° · rain — Summer Sport puts knit sweater + leggings (36) / joggers (37) + leather sneakers + canvas bag into 16° rain with NO jacket and no `· least-bad` tag.

## Ask

- Missing-outerwear gate must fire at 16° rain (check temp window — T-341 covers 8° non-rain; warm-rain layering T-349 covers 24°; gap at 16° rain).
- Athleisure (leggings/joggers + sneakers) at a date context should be tagged least-bad.

## Gates

Tests rows 36/37 fail preferred / tagged least-bad; date 16° rain with a real jacket + proper footwear clean; batch-06/09/11 rain oracle sets hold; CI+arm64.
