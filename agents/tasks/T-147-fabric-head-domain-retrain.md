---
id: T-147
title: Fabric head retrain on segmented worn-domain crops — kills T-107's flat-lay domain-shift caveat
status: review
owner: Wren
reviewer: Onyx
priority: medium
depends_on: [T-104, T-107, T-141]
files:
  - agents/tasks/T-147-fabric-head-domain-retrain.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
  - agents/channels/vision-data.md
  - ml/experiments/train_fabric_glcm_export.py
  - packages/engine/src/fabric-glcm-weights.ts
  - ml/artifacts/probes_fabric_segmented_eval.json
branch: Wren/T-147
updated_at: 2026-12-19T00:40Z
---

## Goal

T-141's scope included the fabric head; the lead's close covered the pair head. This is the remnant: T-107's GLCM fabric classifier trained on Marqo **flat-lay** images (white studio backgrounds), while deployment computes features on **segmented** crops composited over white. The task log called the domain-shift check a pre-ship gate for trusting auto-labels broadly.

The flywheel now holds **20,000 segmented Polyvore crops** whose manifest `image_id` joins directly to `owj_items.parquet` item ids — the same keyword mining that produced T-107's 56k labels. Retraining on segmented crops removes the domain gap at the source.

## Deliverable

1. Retrain the v2-parity GLCM fabric classifier (same 27-feature spec, same export shape — `train_fabric_glcm_export.py` pattern) on the segmented Polyvore subset with keyword labels (item text join; classes ≥200 items).
2. **Dual-head eval on the SAME segmented held-out split**: new head vs the shipped flat-lay head — the domain-shift delta made visible. Honest gate: new head must match/beat the shipped head on the segmented val (mean OvR AUC vs 0.7415-class performance) before weights swap.
3. Weights swap only on gate pass; oracle/A-B/uniqueness ride the standard battery (no engine code changes — constants only).

## Acceptance

- Segmented-domain eval reported before any swap (zero-signal/delta = documented negative, no zombie)
- Heavy battery green on the swapped weights before merge
- [2026-12-19 00:50 UTC] → review, PR #23: union head seg 0.6653 vs shipped 0.6273 (+0.038 deployment), flat 0.7639 vs 0.7415 baseline (+0.022); classes 9→7 (knit 129 / chiffon 39 below the 200-item segmented floor — disclosed); heavy `50421048264` GREEN. Iterations: session eviction retry, flat-arm class filter crash, shipped-head row-order + softmax bugs — all fixed en route.
