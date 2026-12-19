---
id: T-149
title: D9 sheen/luster — classical specular-ratio proxy (top-1% L* − median L*) for matte/satin/metallic
status: in-progress
owner: Marlow
reviewer: Onyx
priority: high
depends_on: [T-107, T-147]
files:
  - packages/schema/src/index.ts
  - packages/engine/src/fabric.ts
  - packages/engine/src/rules.ts
  - apps/mobile/src/lib/tagger.ts
  - ml/experiments/
  - agents/tasks/T-149-sheen-luster-d9.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Marlow/T-149
updated_at: 2026-12-19T04:40Z
---

## Goal

P0 item 4 from `docs/PERCEPTION_DIMENSIONS.md` (D9): sheen/luster perception proxy — specular ratio (top-1% L* − median L*) over garment mask pixels; validate cutoffs against Fashionpedia shiny/dull labels; kills G11 (satin-at-gym) and adds evening nuance.

## Scope

- Classical CV on flywheel crops + on-device tagger path (mask already computed); continuous `sheen` score + optional band (matte/satin/metallic) in schema, legacy no-op.
- Validate on Fashionpedia fine attrs (shiny/dull mentions already on disk) before wiring; report AUC/separation + cutoff evidence; honest negative if signal is weak (no zombie).
- Coordinate with T-107/T-147 fabric head (satin/silk overlap) — don't double-penalize; ship with an engine consumer (G11 satin-at-gym / evening nuance).

## Gates (hard)

- Signal validation reported before merge; legacy no-op; oracle batch-01 16/16+2/2, batch-02 35/35+11/11, sparse 7/7; A/B ≥40%, uniqueness, fuzz; CI/heavy remote only.
