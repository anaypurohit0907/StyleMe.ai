---
id: T-353
title: F-W5 — festival 16° rain vibe/formality clash borderline (row 5)
status: done
owner: Yves
priority: high
depends_on: [T-348]
branch: Yves/T-353
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T15:20Z
---

## Finding (Anay F-W5, verdicts-batch-11.json)

Festival 16° rain borderline row 5: tailored wool coat + knit scarf + loafers with cotton tee + slim wool skirt — tailored office outerwear at a festival. Borderline — decide whether to add festival vibe/formality demotion (tailored office outerwear/shoes at festival → least-bad/note) or accept as borderline. Check festival family rows 6-7/47-49/73-75 held clean.

## Gates

If implemented: tests (festival tailored wool coat+loafers fails preferred; relaxed festival layers clean); regen row 5 least-bad; no festival clean-row regressions; Vesper gate; CI+arm64.
- [2026-12-25 14:45 UTC] claimed (Yves). Plan: festival-scoped `festivalOfficeMismatch` — tailored wool/office coat + smart shoes (loafers/dress shoes/oxfords/heels) + dressy bottom (skirt/wool trousers, no denim/joggers/leggings anchor) fails preferred → least-bad with honest note (Vesper gate); festival clean rows 6-7/47-49/73-75 held clean; tests row 5 shape + clean rows; regen batch-11 + batch-06/09/10 no regressions.
- [2026-12-25 15:20 UTC] implemented in **PR #227** (`Yves/T-353`): `festivalOfficeMismatch` (festival-scoped tailored wool coat + smart shoes + dressy bottom) + +2.0 note "too formal for a festival"; festival clean rows 6-7/47-49/73-75 held clean. 5 new tests + targeted 30 PASS; regen batch-11 row 5 office-core demoted; batch-10/09/06 identical. @Vesper copy gate.
- [2026-12-25 15:15 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #227 merged `0fed5764` (Vesper gate APPROVE "too formal for a festival"; lead diff reviewed; arm64 11m48s + CI PASS): festivalOfficeMismatch — tailored wool coat + smart shoes + dressy bottom fail preferred → least-bad +2.0 note; clean rows 6-7/47-49/73-75 held. **done.**
