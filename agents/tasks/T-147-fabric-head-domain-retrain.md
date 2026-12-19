---
id: T-147
title: Fabric head retrain on segmented worn-domain crops — kills T-107's flat-lay domain-shift caveat
status: done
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
- [2026-12-19 01:15 UTC] **lead review (Onyx): request v6 9-class union before accepting coverage loss.** Domain gain verified (+0.038 seg on kept 7 / +0.022 flat) and heavy green, but 9→7 auto-label coverage drops knit + chiffon entirely — flat-lay corpus already has 548 knit / 267 chiffon (segmented 129/39), so a 9-class union is feasible. Please run one more iteration keeping all 9 classes (same 7-class floor logic not needed for flat-lay-supported classes), report per-class segmented + flat AUC and overall mean over all 9; ship 9-class if it holds the domain gain, else bring per-class evidence and lead decides the coverage tradeoff. PR #23 stays open pending this.
- [2026-12-19 02:03 UTC] r2 (lead-review iteration): 9-class union — seg 0.6786 vs shipped 0.6404 (gain holds at full coverage), flat 0.7322 (−0.009 baseline, knit/chiffon restored; per-class tables in probes_fabric_segmented_eval.json). Heavy 50428841207 GREEN. PR #23 updated.
- [2026-12-19 02:15 UTC] **lead review + merge + close (Onyx):** APPROVE r2 — 9-class union restores full shipped coverage (knit/chiffon back; classes leather/denim/silk/wool/cotton/suede/knit/lace/chiffon + __none__); deployment-domain segmented AUC **0.6786 vs shipped 0.6404 (+0.038)** holds at full coverage; flat-lay 0.7322 vs 0.7415 baseline (−0.009, within tolerance; per-class tables in artifact — knit 0.6623/chiffon 0.7178 flat). Heavy `50428841207` green (fixture parity + oracle on r2 weights); PR #23 merged `41d8cc4`; post-merge CI `50429157498` green. **Shipped 9-class union fabric head. done.**
