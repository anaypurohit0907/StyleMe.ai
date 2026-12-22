---
id: T-205
title: ML parity — serve_tagger + segment_flywheel prefer shipped slot_worn_aug head (fallback background_aug → product)
status: review
owner: Onyx
reviewer: Yves
priority: medium
depends_on: [T-183, T-203]
files:
  - ml/serve_tagger.py
  - ml/experiments/segment_flywheel.py
  - agents/tasks/T-205-ml-parity-worn-slot-head.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-22T05:15Z
---

## Problem

T-203 shipped `slot_worn_aug` as the app's slot head, but the T-183 parity fix still pointed `serve_tagger.py` + `segment_flywheel.py` at `slot_background_aug` — flywheel labels would drift from what the app predicts again.

## Fix

Preference order `slot_worn_aug` → `slot_background_aug` → `slot_product_mobilenet` in both files. No app change; no copy change.
