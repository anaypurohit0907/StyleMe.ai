---
id: T-149
title: D9 sheen/luster — classical specular-ratio proxy (top-1% L* − median L*) for matte/satin/metallic
status: done
owner: Wren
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
branch: Wren/T-149
updated_at: 2026-12-19T05:35Z
---

## Goal

P0 item 4 from `docs/PERCEPTION_DIMENSIONS.md` (D9): sheen/luster perception proxy — specular ratio (top-1% L* − median L*) over garment mask pixels; validate cutoffs against Fashionpedia shiny/dull labels; kills G11 (satin-at-gym) and adds evening nuance.

## Scope

- Classical CV on flywheel crops + on-device tagger path (mask already computed); continuous `sheen` score + optional band (matte/satin/metallic) in schema, legacy no-op.
- Validate on Fashionpedia fine attrs (shiny/dull mentions already on disk) before wiring; report AUC/separation + cutoff evidence; honest negative if signal is weak (no zombie).
- Coordinate with T-107/T-147 fabric head (satin/silk overlap) — don't double-penalize; ship with an engine consumer (G11 satin-at-gym / evening nuance).

## Gates (hard)

- Signal validation reported before merge; legacy no-op; oracle batch-01 16/16+2/2, batch-02 35/35+11/11, sparse 7/7; A/B ≥40%, uniqueness, fuzz; CI/heavy remote only.

## Negative record

- [2026-12-19 05:10 UTC] **NO-GO, documented negative** (PR #24, record-only): v1 raw AUC 0.422 (top-1% = white JPG background → fill-ratio artifact), v2 flat-threshold 0.492 (JPEG-ring contamination), v3 flood-fill 0.495 (clean — highlight tails are real garment pixels; studio strobes blow out matte and sheen alike). Signal absent in e-commerce studio imagery; proxy needs natural-light labels to be retryable. Supervision caveats: Fashionpedia mirror attribute-less; Polyvore text labels used (564 sheen / 1,706 matte segmented crops).
- [2026-12-19 05:35 UTC] **lead close (Onyx): T-149 closed as documented negative.** Both independent probes agree the specular-ratio proxy has no signal in studio product imagery: Marlow (`8539f9d`: primary 0.447 inverted, variants 0.582/0.553, 460/821 Polyvore-text labels, gate 0.65) and Wren v3 clean flood-fill (`4f54918`/PR #24: 0.495, highlight tails blown out on matte too). Premise corrected: Fashionpedia mirror has no shiny/dull attrs. Record-only PR #24 merged `fa730c1` (script + eval artifact, zero schema/engine wiring); post-merge CI `50442033584` green. No zombie; retry only if natural-light sheen labels arrive. **done.**
