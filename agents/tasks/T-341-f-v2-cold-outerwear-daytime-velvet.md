---
id: T-341
title: F-V2 — cold 8° non-rain outerwear gate + daytime velvet coffee scope (rows 73, 74)
status: in-progress
owner: Yves
priority: high
depends_on: [T-339]
branch: Yves/T-341
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T10:15Z
---

## Finding (Anay F-V2, verdicts-batch-10.json)

Coffee 8° (73, 74): velvet dress + heels with NO outerwear at 8° — missing-outerwear rule doesn't fire at 8° for non-rain contexts; skin-tight red velvet + velvet trousers for daytime coffee missed T-334 daytime velvet demotion (check coffee occasion mapping — maybe not in casual/day-out/festival/errands families). Add cold non-rain outerwear gate (below ~12° without outerwear → least-bad/penalty, Vesper gate note) + include coffee in daytime velvet scope.

## Gates

Unit tests (coffee 8° velvet+heels no coat fails preferred; velvet coffee with coat still demoted by T-334 scope; cold coat outfit clean); regen batch-10 rows 73/74 clear/least-bad; no batch-06/09 regressions; CI+arm64.
- [2026-12-25 10:15 UTC] claimed (Yves — Coco had not claimed; taking to keep wave-10 moving). Plan: (1) cold non-rain no-outerwear gate for 5–11° dry (existing ≤4 gate covers freezing; rain keeps rain rules) + weatherRule note "no coat for the cold" + penalty; (2) extend T-334 daytime-velvet demotion scope to coffee; tests rows 73/74 shapes + coat clean + velvet coffee demoted; regen batch-10; Vesper gate on new note.
