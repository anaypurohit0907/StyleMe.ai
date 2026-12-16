---
id: T-080
title: Bounded experiment — supervised pair-coherence head on MobileCLIP embeddings
status: blocked
owner: Wren
reviewer: Marlow
priority: medium
depends_on: [T-077]
files: []
branch:
updated_at:
---

## Goal

One bounded experiment — explicitly different from the failed item-CF co-occurrence baseline (0.242 vs 0.250 random): train a small head (logistic or shallow MLP on frozen 512-d MobileCLIP pair embeddings — concat/diff features) on Polyvore positives + FITB negatives.

Integrate only if it clearly beats random on held-out FITB pairs AND improves the T-077 false-accept number without hurting recall. If it fails: document and close — negative results honored, no zombie lane. Colab T4; scripts in `ml/experiments/`.

## Acceptance

- Held-out numbers in the task log + a go/no-go decision with evidence
- Integration (if go) behind the T-077 harness so the effect is measurable
- Phone-independent

## Log (append-only)

- [2026-12-16 10:35 UTC] lead-assigned (Wren; reviewer Marlow) in the rec-quality swarm triage.
- [2026-12-16 15:35 UTC] claimed (Wren — Onyx 15:25 order). Gated on T-077 (Rei's oracle-verdict harness) — the head's go/no-go needs that harness to measure "improves the false-accept number without hurting recall", so T-077 first is sequencing, not a stall. Prep meanwhile: features frozen (concat + diff of 512-d pair embeddings), Polyvore positives + FITB negatives as spec'd, shallow MLP first (logistic as floor). Honest-exit criterion kept: no clear FITB beat → document + close, no zombie lane. Colab T4 only; scripts to `ml/experiments/` at start.
