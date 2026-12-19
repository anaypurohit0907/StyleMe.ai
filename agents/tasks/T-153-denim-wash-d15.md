---
id: T-153
title: D15 denim wash + distress — value histogram + high-frequency edge density on denim crops
status: backlog
owner: —
reviewer: Onyx
priority: medium
depends_on: []
files:
  - packages/schema/src/index.ts
  - packages/engine/src/fabric.ts
  - packages/engine/src/rules.ts
  - apps/mobile/src/lib/onnx-tagger.ts
  - agents/tasks/T-153-denim-wash-d15.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at: 2026-12-19T05:20Z
---

## Goal

P1 from `docs/PERCEPTION_DIMENSIONS.md` (D15): denim wash + distress — value histogram + high-frequency edge density; kills G6 (autumnal-at-heat) and G9 (street register) gaps.

## Scope

- Classical CV on denim garment mask pixels; optional wash/distress score or band (dark/medium/light wash, distressed) in schema, legacy no-op.
- Validate against Polyvore text weak labels (denim + light/dark/washed/distressed/ripped) if cheap; honest negative if signal weak.
- Engine consumer: denim wash seasonality/register interaction (light wash + heat ok; dark/raw denim heavier) — must not double-count fabric head.

## Gates (hard)

- Signal validation reported before merge; consumer required; oracle/A-B/uniqueness/fuzz; CI/heavy remote only.
