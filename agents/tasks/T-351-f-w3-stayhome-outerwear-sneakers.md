---
id: T-351
title: F-W3 — stay-home 10° tailored wool coat + leather sneakers indoors (rows 11, 12, 13)
status: review
owner: Marlow
pull: https://github.com/anaypurohit0907/StyleMe.ai/pull/229
priority: high
depends_on: [T-348]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - docs/ORACLE_PACKS/judges/
updated_at: 2026-12-25 14:58 UTC
---

## Finding (Anay F-W3, verdicts-batch-11.json)

Stay-home 10° allows tailored tan wool coat + white leather sneakers across City Minimal rows (11,12,13); borderline 79-81 (relaxed cotton jacket + jeans/joggers + sneakers). Home-family outerwear gate: no tailored wool coat, no leather sneakers indoors; relaxed indoor layers only (sweaters/cardigans/slippers/sneakers). Check T-318 stayHomeOverdressed extension + stay-home family.

## Gates

Unit tests (stay-home 10° tailored wool coat + leather sneakers fail preferred → least-bad; relaxed sweater/cardigan clean); regen rows 11/12/13 clear/least-bad; no batch-06/09/10 stay-home regressions; Vesper gate; CI+arm64.
