---
id: T-200
title: Test Lab rider for T-199 Today pick persistence + no-op re-pick toast
status: in-progress
owner: Coco
priority: medium
depends_on: [T199]
files:
  - tests/t199-today-pick.yaml
  - agents/tasks/T-200-today-pick-rider.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
updated_at: 2026-12-22T04:05Z
---

## Problem

T-199 changed Today pick semantics (day-scoped meta persistence, restore on load, no-op re-pick toast `Already logged today — it's resting.`, other offered cards stay tappable). No Test Lab rider covers the Today tab; the behavior change needs device verification.

## Scope

Add `tests/t199-today-pick.yaml` around visible anchors: open Today → tap "Wear this" on an offered outfit → confirmation card appears ("Logged it." / first-wear) → switch tab away and back (or shuffle) → picked card still shows "Picked" (persisted) → tap a different offered outfit → logs (second pick legitimate) → return to first card / re-tap same → toast `Already logged today — it's resting.` and no crash. Keep ≤5 steps, visible anchors only. No app change. Copy already Vesper-gated for T-199 toast.

## Log

- [2026-12-22 04:10 UTC] built → **PR #66** (`Coco/T-200` @ `a6be957e`): `tests/t199-today-pick.yaml` (5 steps: capture 3 pieces → Today → Wear this → "Logged it."/"First one's logged." + "Picked" → tab away/back persists → Shuffle keeps confirmation). YAML valid. Coverage note: depth mode (<15 photos) shows one card; second-outfit path + fast double-tap toast not rider-reachable.
