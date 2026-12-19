---
id: T-154
title: D16 heel height / shoe construction — shoe-mask aspect + heel-region contrast (heel band)
status: in-progress
owner: Viv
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
branch: Viv/T-154
updated_at: 2026-12-19T04:37Z
---

## Goal

P1 from `docs/PERCEPTION_DIMENSIONS.md` (D16): heel height / shoe construction — shoe-mask aspect + heel-region contrast; retail band labels; kills G4 (party floor) and G8 (proportion).

## Scope

- Classical CV from shoe cutout mask/geometry (u2netp mask already computed); optional heel band (flat/low/mid/high) in schema, legacy no-op.
- T-113 shoe class was closed negative on frozen embeddings; this is the pixel/geometry proxy lane, not an embedding probe — validate against Polyvore shoe text labels (heel/pump/stiletto/wedge/flat/loafer) if feasible; honest negative if weak.
- Engine consumer: occasion floor / proportion pairing (heel band with dress/silhouette).

## Gates (hard)

- Signal validation reported before merge; consumer required; oracle/A-B/uniqueness/fuzz; CI/heavy remote only.

## Log (append-only)

- [2026-12-19 04:37 UTC] claimed (Viv, no-standby order): unowned medium, and I own the T-113 dependency — know the shoe-label situation first-hand (GT = "shoe" no subtype; Polyvore text ~2.5k shoe items, 61.9% heel-word coverage within shoes; 10,428 shoe-slot flywheel crops). Plan: (1) read the mask/geometry data path (segmentGarment output, T-115 silhouette profile, T-112 colorimetry as the classical-CV consumer pattern); (2) define heel-band geometry features (shoe-mask aspect + heel-region contrast per D16); (3) signal validation vs Polyvore shoe text bands on remote Colab (honest gate: report before merge, negative is a valid outcome); (4) schema optional field + engine consumer (occasion floor / proportion pairing) only if validation passes.
