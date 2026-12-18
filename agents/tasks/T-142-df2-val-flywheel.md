---
id: T-142
title: DF2 val flywheel source — Kaggle-token-gated corpus expansion
status: blocked
owner: —
reviewer: Onyx
priority: low
depends_on: [T-104]
files:
  - ml/experiments/segment_flywheel.py
  - agents/tasks/T-142-df2-val-flywheel.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at: 2026-12-18T21:35Z
---

## Goal

Add DeepFashion2 val as a flywheel source (T-104 remaining follow-up). Blocked on a Kaggle token on the Colab VM (no local creds) — ask Anay to add `KAGGLE_TOKEN`/kaggle.json secret when convenient; otherwise corpus target already cleared 100k via FPI + Fashionpedia + Polyvore.
