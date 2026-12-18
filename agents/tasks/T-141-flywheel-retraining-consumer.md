---
id: T-141
title: Flywheel retraining consumer — use 105k crops to retrain pair-coherence / fabric / register heads
status: in-progress
owner: Wren
reviewer: Onyx
priority: high
depends_on: [T-104]
files:
  - ml/experiments/train_pair_coherence.py
  - ml/experiments/train_pair_coherence_export.py
  - ml/models/pair_coherence_head.onnx
  - packages/engine/src/pair-head-weights.ts
  - agents/tasks/T-141-flywheel-retraining-consumer.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Wren/T-141
updated_at: 2026-12-19T00:30Z
---

## Goal

Consume the T-104 flywheel dataset (105,747 crops / 20,831 pairs: Fashionpedia 5,932, FPI 39,494, fashionpedia-train 40,321 GT-labeled worn street crops with head==GT 31%, Polyvore 20,000) to retrain the pair-coherence head and other learned components for the 99% push.

## Scope

1. **Pair-coherence head:** retrain on flywheel co-worn pairs (20,831 pairs) with GT slot labels; compare held-out AUC against current T-080 head (0.982 DF2); export pure-TS weights (pair-head-weights pattern) only if eval beats/matches; keep silent-without-embeddings contract + oracle/A-B/uniqueness/fuzz gates.
2. **Worn-street gap:** 40k GT-labeled worn crops (head==GT 31% = the 0.534 street/OOD collapse) — retrain/evaluate slot/subtype heads or fabric/register lanes as signal allows; honest gates (no zombie).
3. **Downstream:** feed T-113 arm (b) / T-107 follow-ups where the same corpus applies; coordinate with T-140's crop-quality gate flags (fragmented masks routed to audit).

## Gates (hard)

- Held-out eval reported before any weights merge; pure-TS/ONNX envelope respected; oracle batch-01 16/16+2/2, batch-02 35/35+11/11, sparse 7/7; A/B ≥40%, uniqueness, fuzz; CI/heavy remote only.
