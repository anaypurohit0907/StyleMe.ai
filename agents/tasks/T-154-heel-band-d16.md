---
id: T-154
title: D16 heel height / shoe construction — shoe-mask aspect + heel-region contrast (heel band)
status: backlog
owner: —
reviewer: Onyx
priority: medium
depends_on: [T-113]
files:
  - packages/schema/src/index.ts
  - packages/engine/src/rules.ts
  - apps/mobile/src/lib/onnx-tagger.ts
  - agents/tasks/T-154-heel-band-d16.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at: 2026-12-19T05:20Z
---

## Goal

P1 from `docs/PERCEPTION_DIMENSIONS.md` (D16): heel height / shoe construction — shoe-mask aspect + heel-region contrast; retail band labels; kills G4 (party floor) and G8 (proportion).

## Scope

- Classical CV from shoe cutout mask/geometry (u2netp mask already computed); optional heel band (flat/low/mid/high) in schema, legacy no-op.
- T-113 shoe class was closed negative on frozen embeddings; this is the pixel/geometry proxy lane, not an embedding probe — validate against Polyvore shoe text labels (heel/pump/stiletto/wedge/flat/loafer) if feasible; honest negative if weak.
- Engine consumer: occasion floor / proportion pairing (heel band with dress/silhouette).

## Gates (hard)

- Signal validation reported before merge; consumer required; oracle/A-B/uniqueness/fuzz; CI/heavy remote only.
