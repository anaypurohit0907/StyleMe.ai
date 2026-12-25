---
id: T-365
title: VISION.md + FLYWHEEL.md — ML/vision deep dive (models, params, metrics, datasets, training)
status: done
owner: Wren
priority: medium
depends_on: []
branch:
files:
  - docs/VISION.md
  - docs/FLYWHEEL.md
updated_at: 2026-12-25T18:05Z
---

## Ask (Anay order 18:05 UTC)

Deep technical docs:
- `docs/VISION.md`: every model (MobileCLIP-S1 22.2M, slot background-aug/product 1.5M each, subtype v2 1.6M, u2netp 1.3M, pair coherence head 1,645, 4 linear probes 17,442) — job, input/output, size, accuracy/IoU/AUC metrics, training data, ONNX runtime usage in app, Expo Go mock vs real pipeline, asset bundling (vision-v2 release, mobileclip 89MB untracked).
- `docs/FLYWHEEL.md`: dataset map (local 3.5GB flywheel, 206,633 crops / 65,831 pairs, sources Fashionpedia/Polyvore/FPI/ABO), labeling pipeline, training notebooks 00–05, experiments/evals, GitHub release backups (flywheel-corpus-1), how retraining happens, how new data flows in.
- Reference real numbers from `ml/` artifacts/eval reports and current code; no invented metrics.

## Gates

Numbers cross-checked against artifacts/eval files; links valid; reviewed; CI PASS (docs-only).
- [2026-12-25 18:40 UTC] claimed (Wren). Plan: harvest REAL numbers from ml/ (README, notebooks 00-05, artifacts/eval reports, taxonomy/probes/prompt_embeddings metadata, mobile ONNX pipeline code) before writing a line; no invented metrics; cross-check every number against the artifact that produced it. Branch `Wren/T-365` after data harvest.
- [2026-12-25 19:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #241 merged `ee4e0241` (docs-only; files verified: docs added only): **done.** T-368 verification pass covers link/drift audit.
- [2026-12-25 19:00 UTC] **done** — PR #241 merged: docs/VISION.md + docs/FLYWHEEL.md live; branch/worktree cleaned.
