---
id: T-298
title: batch-06 — rain × open footwear: sandals/heels in rain have no rain-shoe mismatch penalty
status: done
owner: Wren
priority: high
depends_on: [T-297]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - docs/ORACLE_PACKS/batch-06.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-24T08:45Z
---

## Problem (batch-06 judges Wren 15/18, Rei 17/22, Marlow 22/26 — consensus)

Rain × open footwear is the dominant new down family: sandals/heels in rain (rows 26, 34, 36, 61–63, 67, 68; borderlines 8, 13, 14, 46, 51). `weatherRule` rain branch checks outerwear but not shoe suitability. No rain-shoe mismatch penalty exists.

## Ask

Add rain × open-shoe penalty/gate: sandals (subtype sandals/sandal) and heels (subtype heels/heel) in rain → penalty + honest note (e.g. "open shoes in rain"); boots/closed shoes preferred. Keep non-rain contexts untouched; keep warm-rain contexts reasonable (rain at 20°C+ sandals still bad? judges say rain × open footwear down across rows — apply rain rule regardless of temp, maybe softer at hot temps; check rows). Add engine tests; regen batch-06 + judges re-rate; heavy gates (A/B ≥40%, uniqueness, fuzz, hard-case pack).

## Gates

batch-06 rain rows clear (or least-bad marked); no regression batch-01/02/05/hard-case; heavy green; judges re-rate.

- [2026-12-24 08:00 UTC] claimed (Wren — the class I identified first in my batch-06 rating). Design: `rainShoeMismatch(items, isRaining)` — sandals + heels in rain → per-shoe penalty + note; boots/closed shoes clean; softer at ≥24° (hot-rain sandals are less wrong than cold-rain); `tasteCompatible` gate routes to least-bad.
- [2026-12-24 10:15 UTC] **done** — PR #176 merged `87faab80`: rainShoeMismatch live (sandals/heels in rain, cold 0.35 / hot 0.15, boots clean, taste gate 0.3); branch/worktree cleaned.
