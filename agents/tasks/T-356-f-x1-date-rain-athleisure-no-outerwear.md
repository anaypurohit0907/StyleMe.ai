---
id: T-356
title: F-X1 date 16° rain — unmarked athleisure + no outerwear (rows 36,37)
status: done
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
- [2026-12-25 18:30 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #237 merged `d55556bb` (lead rebased `0a8929bf`; Viv 163/163; Vesper gate APPROVE "too athletic for a date"; Wren APPROVE; arm64 10m16s + CI PASS): date/date-night cool-rain no-outerwear any-fabric gate (T-322 light-fabric scope superseded by T-360 band-wide) + rain-coupled leggings/joggers at date <24° → least-bad; pre-T-360 pin updated. **done.**
