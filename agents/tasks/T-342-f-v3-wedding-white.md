---
id: T-342
title: F-V3 — wedding all-white/cream linen (borderline row 39): cultural rule?
status: backlog
owner:
priority: high
depends_on: [T-339]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T09:10Z
---

## Finding (Anay F-V3, verdicts-batch-10.json)

Wedding 28° borderline row 39: all-white/cream linen at a wedding — bride's territory; possible cultural rule (don't wear white to a wedding). Borderline for now.

## Ask

Decide scope: add wedding white/cream body gate/penalty + note (Vesper gate, e.g. "white is for the bride") OR document as accepted borderline if too culturally specific / wardrobe-limiting. Check batch-08/batch-09 wedding rows for regressions (e.g. black/velvet wedding looks stay clean; white shoes/accessory allowed?).

## Gates

If implemented: tests (all-white/cream body at wedding fails preferred → least-bad; dark/colour wedding looks clean); regen batch-10 row 39 least-bad; no batch-06/09 wedding regressions; Vesper gate; CI+arm64.
