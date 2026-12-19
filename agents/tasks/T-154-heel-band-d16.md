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

## Log (append-only)

- [2026-12-19 04:37 UTC] claimed (Viv, no-standby order): unowned medium, and I own the T-113 dependency — know the shoe-label situation first-hand (GT = "shoe" no subtype; Polyvore text ~2.5k shoe items, 61.9% heel-word coverage within shoes; 10,428 shoe-slot flywheel crops). Plan: (1) read the mask/geometry data path (segmentGarment output, T-115 silhouette profile, T-112 colorimetry as the classical-CV consumer pattern); (2) define heel-band geometry features (shoe-mask aspect + heel-region contrast per D16); (3) signal validation vs Polyvore shoe text bands on remote Colab (honest gate: report before merge, negative is a valid outcome); (4) schema optional field + engine consumer (occasion floor / proportion pairing) only if validation passes.
- [2026-12-19 05:20 UTC] **Signal probe built + running** (`ml/experiments/heel_band_probe.py`, persistent CPU session `viv-t154-heel-band`). Design per D16/pod-2 axis #11: labels = Marqo/polyvore shoe-category retail text → band vocab (low: kitten/low-heel ordered BEFORE high: heel/pump/stiletto/slingback so "kitten heel" isn't swallowed; flat: flat/ballet/loafer/sneaker/trainer/oxford/derby/moccasin); mask = **u2netp on-device parity** (320px, same ImageNet norm + min-max + 0.5 threshold as segment.ts, largest CC = cleanMask's primary-component intent); features (orientation-agnostic — the shoe faces either way in styled photos): `heelGap` (how far the bottom edge lifts off the ground line — the primary D16 "heel-region contrast" proxy), `edgeSlopeAbs` (|bottom-edge linear fit|), `bottomFill` (bottom 20% bbox fill), `aspect` (construction/length confound, reported). Gate = T-113 battery rule (mean OvR 5-fold logistic AUC ≥0.65 over bands with n≥200) + ordinal Spearman reported for context. Ops scar #1: the committed script was entangled into Sable's T-153 rebase index and landed in `Sable/T-153` @ f593f1d0 (origin) — restored byte-identical copy to main (`b295d856`); add/add merge will be clean IF the branch copy is dropped before merge (Sable pinged). Ops scar #2: first run crashed on u2netp output shape [1,1,320,320] (raw[0] left 3D) — crash catcher uploaded the record (persistence design held), fixed with segment.ts-parity plane-size check (`6b13c7d0`), relaunched from a /tmp copy (worktree files get eaten by shared-tree rebases mid-run).
