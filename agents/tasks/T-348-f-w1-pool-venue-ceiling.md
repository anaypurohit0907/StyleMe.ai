---
id: T-348
title: F-W1 pool 18° venue ceiling — no tailored wool coats/scarves, no jeans, no leather outerwear (rows 1,40,41,42,67; border 68,69)
status: backlog
owner:
priority: high
depends_on: [T-346]
branch:
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T14:25Z
---

## Finding (Anay F-W1, verdicts-batch-11.json)

pool 18° allows heavy city outerwear & jeans:
- row 1: tailored tan wool coat + grey knit scarf + jeans + leather sneakers poolside
- rows 40-42: boxy brown leather jacket at pool
- row 67: jeans at pool
- borderline 68,69: shorts/joggers + cotton jacket

## Ask

Pool venue ceiling: pool is swim-adjacent — no tailored wool coat, no scarf, no jeans, no leather outerwear at pool. Light cotton/linen layers, shorts/swim, sandals/sneakers/canvas OK. Borderline 68/69 (relaxed cotton jacket) stay acceptable or tag least-bad.

## Gates

Tests for rows 1/40/41/42/67 fail preferred → least-bad; light pool outfits (shorts, tee, sandals, cotton layer) clean; no regressions in batch-06/08/09/10 (pool didn't exist before — check beach rows); CI+arm64; Vesper gate on any copy.
