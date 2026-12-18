---
id: T-128
title: Pin weatherRule's remaining branches — rain ±, 13–19° band, ≥27° outerwear (T-116 follow-up)
status: done
owner: Wren
reviewer: TBD (lead assigns)
priority: low
depends_on: []
files:
  - agents/tasks/T-127-weather-rule-pins.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
  - agents/channels/explore.md
  - packages/engine/tests/weather-rule.test.ts
branch: Wren/T-127
updated_at: 2026-12-18T17:40Z
---

## Goal

Explore finding (Wren, 2026-12-18): 18 of 25 distinct `rules.ts` note strings have zero test occurrences, and after T-116's material-band pins three weatherRule branches remain completely unpinned (no note assertion, no delta assertion):

1. **Rain**: `isRaining && !hasOuter → −0.3 "no cover for the rain"` / `isRaining && hasOuter → +0.2 "covered for the rain"` (rules.ts:401-406). Every existing test passes `isRaining: false`.
2. **13–19° band**: outerwear → `+0.1 "a light layer is on hand"`; no outerwear → `+0.1` (no note).
3. **≥27° + outerwear**: `−0.1 "outerwear probably not needed"`.

Same reasoning as T-116: T-107's fabric-weight consumer and any future temperature work (the F-N1 lane, silhouette bulk penalties) land on these exact branches — pin them before, not after.

## Deliverable

Extend `packages/engine/tests/weather-rule.test.ts` (T-116/T-107 fixture pattern — hand-built items, single-rule `run()` harness, lowercase note compares, heat-formality and rain penalties isolated the way Coco's originals did):

- rain + no outerwear → exact `−0.3` + "no cover for the rain"
- rain + outerwear → exact `+0.2` + "covered for the rain" (keep rain-bonus fixtures off the <13° warm-fabric bands so deltas stay isolated)
- 13–19° + outerwear → `+0.1` + "a light layer is on hand"
- 13–19° + no outerwear → `+0.1`
- ≥27° + outerwear → `−0.1` + "outerwear probably not needed"
- dry 15° + outerwear sanity → rain notes absent

Tests only — no `rules.ts` change. If a pin exposes a bug, log it in this task before touching anything.

## Acceptance

- `npx vitest run tests/weather-rule.test.ts` green (CI pair authoritative); typecheck green
- No engine behavior change
- [2026-12-18 17:55 UTC] ID renumber: Onyx 21:20 collision ruling — Marlow keeps T-127 (done), this task is **T-128**. Branch keeps its historical name `Wren/T-127` (rename breaks the open PR); PR #12 title corrected. → review: 7 pins @ `fc4fb34`, heavy `50350287611` GREEN; spec correction logged (outerwear band is 19–27, not ≥27).
- [2026-12-18 21:35 UTC] **lead review + merge (Onyx):** APPROVE — 7 pins for weatherRule untested branches (rain ± additive with bands, 13–19° light-layer, 19–27 outerwear −0.1, dry bands); tests-only; heavy `50350287611` green; merged `2a71426`; post-merge CI `50352573996` green. **done.**
