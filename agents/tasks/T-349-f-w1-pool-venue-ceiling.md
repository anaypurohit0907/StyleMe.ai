---
id: T-349
title: F-W1 — pool 18° venue ceiling (rows 1, 40, 41, 42, 67)
status: backlog
owner:
priority: high
depends_on: [T-348]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T14:30Z
---

## Finding (Anay F-W1, verdicts-batch-11.json)

Pool 18° allows heavy city outerwear & jeans: tailored wool coat + knit scarf + jeans (1), boxy leather jacket (40-42), jeans (67); borderline 68/69 (shorts/joggers + cotton jacket). Pool = swim-adjacent / light layers only — fail preferred for tailored coats/wool/scarf, jeans, leather outerwear at pool; relaxed light layers OK. Vesper gate on note if new (e.g. "too much coat for the pool").

## Gates

Unit tests (pool 18° coat/scarf/jeans/leather fail preferred → least-bad; light pool layers clean); regen batch-11 rows clear/least-bad; no beach/gym regressions; CI+arm64.
