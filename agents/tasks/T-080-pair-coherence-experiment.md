---
id: T-080
title: Bounded experiment — supervised pair-coherence head on MobileCLIP embeddings
status: backlog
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
