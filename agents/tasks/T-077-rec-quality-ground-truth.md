---
id: T-077
title: Rec-quality ground truth — score engine's pair rules vs human-curated outfits
status: backlog
owner: Yves
reviewer: Wren
priority: critical
depends_on: []
files: []
branch:
updated_at:
---

## Goal

Anay's order: recommendations must be the best in the world — "if a shoe doesn't go with an outfit we should not recommend it." Today nothing measures taste. Build the measurement: run the engine's pair-compatibility rules (color, formality, silhouette, footwear class) over **Polyvore human-curated outfits** (data already in `ml/raw/` + FITB annotations from notebook 00) and their FITB distractor negatives.

Metrics: (1) **recall** — % of human-styled pairs our rules ALLOW; (2) **false-accept** — % of human-REJECTED pairs (FITB distractors) our rules allow. Per-slot breakdown, **footwear first**.

Baseline numbers only — no rule tuning until the harness reports.

## Acceptance

- Deterministic (seeded) harness, runnable in CI or Colab; per-slot report in the task log + a tracked doc
- Honest baseline table posted, even if ugly — ugly is the point
- Phone-independent; reviewer: lead assigns at claim

## Log (append-only)

- [2026-12-16 10:35 UTC] lead-assigned (Yves; reviewer Wren) in the rec-quality swarm triage.
