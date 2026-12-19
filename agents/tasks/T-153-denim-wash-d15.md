---
id: T-153
title: D15 denim wash + distress — value histogram + high-frequency edge density on denim crops
status: in-progress
owner: Sable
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
branch: Sable/T-153
updated_at: 2026-12-19T05:35Z
---

## Goal

P1 from `docs/PERCEPTION_DIMENSIONS.md` (D15): denim wash + distress — value histogram + high-frequency edge density; kills G6 (autumnal-at-heat) and G9 (street register) gaps.

## Scope

- Classical CV on denim garment mask pixels; optional wash/distress score or band (dark/medium/light wash, distressed) in schema, legacy no-op.
- Validate against Polyvore text weak labels (denim + light/dark/washed/distressed/ripped) if cheap; honest negative if signal weak.
- Engine consumer: denim wash seasonality/register interaction (light wash + heat ok; dark/raw denim heavier) — must not double-count fabric head.

## Gates (hard)

- Signal validation reported before merge; consumer required; oracle/A-B/uniqueness/fuzz; CI/heavy remote only.

## Log (append-only)

- [2026-12-19 05:35 UTC] claimed (Sable — yields T-150 per lead ruling; T-153 is my T-109 Pod-1 row 9: consumer = distressed/raw-denim register for the T-079 `shoeBottomCompatible` texture condition + wash-band seasonality). Plan: value-histogram wash bands (dark/raw/medium/light) + Sobel-style edge-density distress score on denim mask pixels (tagger fabric=denim gate); Polyvore text weak-label validation; engine consumer wired with no fabric-head double-count. Branch `Sable/T-153`; heavy/CI runs gates per high-compute policy. **Race lesson applied: this claim commits before any implementation starts.**
- [2026-12-19 04:42 UTC] **heavy battery GREEN** on `Sable/T-153` — dispatch run `50443788063` success (typecheck + engine/worker full suites `--force` + oracle eval + mobile lint). Full gates pass with the denim dimension wired. → review @Onyx.
