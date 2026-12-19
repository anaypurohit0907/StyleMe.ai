---
id: T-151
title: D13 pattern scale/boldness — FFT dominant spatial frequency + edge density to kill G10 pattern clash
status: in-progress
owner: Coco
reviewer: Onyx
priority: medium
depends_on: []
files:
  - packages/schema/src/index.ts
  - packages/engine/src/fabric.ts
  - packages/engine/src/rules.ts
  - apps/mobile/src/lib/tagger.ts
  - ml/experiments/
  - packages/engine/src/pattern-scale.ts
  - packages/engine/src/index.ts
  - packages/engine/src/tunables.ts
  - packages/engine/tests/pattern-scale.test.ts
  - agents/tasks/T-151-pattern-scale-d13.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Coco/T-151
updated_at: 2026-12-19T04:30Z
---

## Goal

P1 from `docs/PERCEPTION_DIMENSIONS.md` (D13): pattern scale/boldness — print SIZE read before print identity; FFT dominant spatial frequency + edge density; validates against Fashionpedia pattern labels (2,034 mentions on disk); kills G10 (two bold prints / clashing scales).

## Scope

- Classical CV on garment mask pixels (flywheel crops for validation + on-device tagger); continuous scale/boldness score with optional band (small/medium/large print); legacy no-op.
- Validate on Fashionpedia pattern mentions if feasible; honest negative if signal weak.
- Engine consumer: pattern-clash pairing rule (bold×bold penalty, small-scale compatibility) — must not double-count with fabric/color rules.

## Gates (hard)

- Consumer required; oracle/A-B/uniqueness/fuzz; CI/heavy remote only.
