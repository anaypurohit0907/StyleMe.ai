---
id: T-342
title: F-V3 — wedding all-white/cream linen (borderline row 39): cultural rule?
status: done
owner: Yves
priority: high
depends_on: [T-339]
branch: Yves/T-342
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T10:05Z
---

## Finding (Anay F-V3, verdicts-batch-10.json)

Wedding 28° borderline row 39: all-white/cream linen at a wedding — bride's territory; possible cultural rule (don't wear white to a wedding). Borderline for now.

## Ask

Decide scope: add wedding white/cream body gate/penalty + note (Vesper gate, e.g. "white is for the bride") OR document as accepted borderline if too culturally specific / wardrobe-limiting. Check batch-08/batch-09 wedding rows for regressions (e.g. black/velvet wedding looks stay clean; white shoes/accessory allowed?).

## Gates

If implemented: tests (all-white/cream body at wedding fails preferred → least-bad; dark/colour wedding looks clean); regen batch-10 row 39 least-bad; no batch-06/09 wedding regressions; Vesper gate; CI+arm64.
- [2026-12-25 09:50 UTC] claimed (Yves — Marlow had not claimed; taking narrow scope). Decision: implement narrow cultural rule — wedding + ALL body pieces white/cream (dress or top+bottom) fails preferred → least-bad; white top + navy bottom stays clean (not all-white), white shoes/accessory allowed, dark/colour wedding looks clean, non-wedding untouched; +2.0 note "white is for the bride" (Vesper gate); tests row 39 + mixed/black wedding clean; regen.
- [2026-12-25 10:05 UTC] implemented in **PR #218** (`Yves/T-342`): narrow `brideWhiteMismatch` (wedding + all body pieces white/cream) gate + +2.0 note "white is for the bride"; mixed/black/white-accessory/non-wedding clean. 6 new tests + targeted 26 PASS; regen batch-10 row 39 replaced (pink chiffon + blue linen); batch-09-regen identical. @Vesper copy gate on the note.
- [2026-12-25 09:35 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #218 merged `8c4229c5` (Vesper gate APPROVE "white is for the bride"; lead diff reviewed; arm64 15m16s + CI PASS): narrow brideWhiteMismatch — all body pieces white/cream at wedding fail preferred, +2.0 note; mixed/accessories/dark looks clean. **done.**
