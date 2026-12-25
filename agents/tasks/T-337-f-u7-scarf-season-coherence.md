---
id: T-337
title: F-U7 — knit scarf + cotton shorts mixed-season coherence (borderline 39, 48, 50, 51)
status: in-progress
owner: Yves
priority: high
depends_on: [T-330]
branch: Yves/T-337
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T09:15Z
---

## Finding (Anay F-U7, verdicts-batch-09.json)

Knit scarf with cotton shorts coherence (borderline 39, 48, 50, 51): mixed-season accessories (warm scarf + summer garments) read incoherent even in least-bad rows. Add mixed-season coherence demotion/note (warm knit/wool scarf with shorts/summer fabrics; least-bad ranking + honest note, Vesper gate).

## Gates

Unit tests (knit scarf + cotton shorts demoted/noted; cold outfit scarf+trousers clean); regen batch-09 rows 39/48/50/51 least-bad/clear; no batch-06 regressions; Vesper gate; CI+arm64.
- [2026-12-25 09:15 UTC] claimed (Yves). Plan: least-bad-only mixed-season coherence — confident knit/wool scarf accessory + shorts subtype or linen/chiffon body → +2.4 penalty + note "a knit scarf with summer pieces mixes seasons" (Vesper gate); cold scarf+trousers clean; normal pass untouched (uniqueness-safe); tests rows 39/48/50/51 + cold clean; regen batch-09; no batch-06 regressions.
