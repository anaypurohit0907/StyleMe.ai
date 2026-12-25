---
id: T-349
title: F-W1 — pool 18° venue ceiling (rows 1, 40, 41, 42, 67)
status: done
owner: Yves
priority: high
depends_on: [T-348]
branch: Yves/T-349
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T15:05Z
---

## Finding (Anay F-W1, verdicts-batch-11.json)

Pool 18° allows heavy city outerwear & jeans: tailored wool coat + knit scarf + jeans (1), boxy leather jacket (40-42), jeans (67); borderline 68/69 (shorts/joggers + cotton jacket). Pool = swim-adjacent / light layers only — fail preferred for tailored coats/wool/scarf, jeans, leather outerwear at pool; relaxed light layers OK. Vesper gate on note if new (e.g. "too much coat for the pool").

## Gates

Unit tests (pool 18° coat/scarf/jeans/leather fail preferred → least-bad; light pool layers clean); regen batch-11 rows clear/least-bad; no beach/gym regressions; CI+arm64.
- [2026-12-25 15:05 UTC] implemented in **PR #225** (`Yves/T-349`): `poolVenueMismatch` gate + +2.4 note "poolside calls for lighter layers"; 6 new tests + targeted 26 PASS; regen batch-11 91→95 (rows 1/40/41/42/67 clear/least-bad; 68/69 clean); batch-10 identical. @Vesper copy gate.
- [2026-12-25 15:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #225 merged `9e8db4ec` (Vesper gate APPROVE "poolside calls for lighter layers"; lead diff reviewed; arm64 12m42s + CI PASS): poolVenueMismatch — wool/leather/suede or tailored coat outerwear, jeans, scarf fail preferred at pool; relaxed cotton jacket/shorts/tank/joggers clean. **done.**
