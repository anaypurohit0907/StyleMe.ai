---
id: T-183
title: Worn-crop slot collapse + label parity — retrain slot head on 121k GT worn crops; align flywheel/serve_tagger to shipped background_aug head
status: in-progress
owner: Yves
reviewer: Onyx
priority: high
depends_on: [T-156, T-163]
files:
  - ml/experiments/segment_flywheel.py
  - ml/serve_tagger.py
  - docs/FLYWHEEL_SLOT_GAP.md
  - agents/tasks/T-183-worn-slot-head-retrain.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-183
updated_at: 2026-12-21T19:50Z
---

## Why (finding, Yves 2026-12-21)

`docs/FLYWHEEL_SLOT_GAP.md`: on T-161-fixed relabel rows, slot head == GT is
**95.5% on FPI flat-lays but 32.4% on worn street crops** (shoes recall 3.9%,
top 19.2%, dress 15.5%). Zero-shot (58.9%) and probe (48.4%) beat the head on
worn. Head confidence is misleading (1,919/11,001 wrong predictions at ≥0.9).
Model-parity gap: app ships `slot_background_aug.onnx` (clutter 0.925) but
flywheel relabel + `serve_tagger.py` use `slot_product_mobilenet.onnx`
(clutter 0.387) — manifest slot labels are not what the app predicts.

## Scope

1. **Parity fix (small)**: load `slot_background_aug.onnx` in `segment_flywheel.py` + `serve_tagger.py` (add artifact to bundle / ml/artifacts); verify flat-lay parity vs shipped.
2. **Worn-robust retrain**: slot head on 121,207 GT-labeled worn crops (fashionpedia-train) + 39,494 FPI + T-009 bed/floor background augmentation — target worn recall > flat-lay baseline without losing FPI accuracy (Colab T4, T-009 recipe).
3. Keep `gt_slot` as the supervised label for worn sources; tagger slot fields remain the audit queue.
- [2026-12-21 19:50 UTC] claimed (Yves, no-idle). Part 1 parity fix now; part 2 retrain script adapted from T-009 recipe on 121k worn GT + 39.5k FPI; Colab run when a T4 slot frees.
