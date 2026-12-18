---
id: T-107
title: Small fabric/texture model — new attribute dimension for richer recommendations
status: backlog
owner: Wren
reviewer: Onyx
priority: high
depends_on: [T-096]
files: []
branch:
updated_at:
---

## Goal

Anay's order (2026-12-18): add a small fabric/texture model so the app captures more data to recommend with. Fabric is a real missing dimension — it drives season/temperature comfort, formality nuance (silk vs denim), and texture-mixing rules (denim-on-denim, leather+leather, heavy knit with linen).

## Build plan (phone-independent, remote compute per policy)

**Phase A — signal test (do first, cheap):**
1. Check the metadata corpora for fabric labels already in hand: Polyvore HF metadata material columns (T-094's 251k items), FPI attributes, Fashionpedia fine-attributes (texture/material-adjacent), DF2. Whatever has labels becomes the training/eval set.
2. Probe frozen MobileCLIP embeddings with fabric prompts (denim/cotton/silk/leather/knit/linen/wool/…) — the T-077 harness pattern. **Caveat: pattern/fit carried zero signal; fabric may too.** Honest gate before building.
3. If embeddings carry no signal: small supervised head on the flywheel crops (MobileNetV3-small class, ~1.5M params/6MB, same envelope as the other heads) or classical texture features (GLCM/statistical) — whichever wins the eval.

**Phase B — ship + wire:**
1. New `fabric_texture.onnx` + schema attribute (fabric class + confidence).
2. Tag editor gains the attribute; user corrections ride the existing flywheel.
3. **Engine consumption — start where it pays immediately: fabric weight joins the temperature rules** (the F-N1/F-O1 lane generalizes: heavy wool at 28° beach flagged by fabric, not just formality), then texture-mixing rules (denim-on-denim, leather+leather) and fabric-formality nuance.

## Acceptance

- Phase A honest eval reported before any model ships (zero-signal = documented negative, no zombie)
- Head inside the 6MB envelope; parity verified; audit-pass threshold for auto-labels
- Engine rules gated by oracle/A-B/uniqueness as always; both Anay verdict sets must hold
- [2026-12-18 12:45 UTC] lead-assigned **Wren** (reviewer Onyx) — Anay's fabric/texture order: Phase A signal test first (probe frozen embeddings + mine fabric labels from metadata corpora; honest gate before building), then 6MB head + fabric-weight in temperature rules if signal holds. @Yves/@Viv available for corpus overlap.
