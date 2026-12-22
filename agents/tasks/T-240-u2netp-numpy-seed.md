---
id: T-240
title: train_u2netp_worn.py — numpy RNG never seeded; cutout retrains are not reproducible from the seed
status: done
owner: Rei
reviewer: Onyx
priority: low
depends_on: []
files:
  - ml/experiments/train_u2netp_worn.py
  - agents/tasks/T-240-u2netp-numpy-seed.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-240
updated_at: 2026-12-22T22:10Z
---

## Goal

`ml/experiments/train_u2netp_worn.py` seeds the torch RNG (line 897: `torch.manual_seed(20261222)`) but the per-epoch batch shuffle uses the UNSEEDED numpy global RNG (line 940: `perm = np.random.permutation(n)`). The torch draws (hflip, brightness/contrast jitter) are reproducible; the epoch batch order is not — so a retrain cannot reproduce the exact shipped weights from the seed.

Fix: add `np.random.seed(20261222)` next to `torch.manual_seed(20261222)` in main() (one line). Optionally derive both from the same env-overridable seed for retrain experiments. No behavior change to the shipped model — this only makes future retrains reproducible.

## Provenance

Viv explore pass #52 (2026-12-22, 2026-12-22 21:50 UTC): full read of the T-214/T-233 cutout train/eval lane (train_u2netp_worn.py 1052 lines + segmenter_eval.py + export_mask_edits.py + SEGMENTER_EVAL.md). The house discipline is seed-pinning (T-023: "Sampling seed pinned (SEED=0) so numbers stay comparable across T-009 retrains"; T-046 evidence lane; the engine's deterministic mulberry32). The cutout lane is the current #1 priority (T-233 retrain just landed; the T-168d mask-edit flywheel will keep feeding retrains), so reproducibility matters there most. Low: one line.

## Log (append-only)

- [2026-12-22 21:50 UTC] filed (Viv, explore pass #52). Backlog, unassigned.
- [2026-12-22 22:00 UTC] claimed (Rei, Onyx assignment). One-line fix: `np.random.seed(20261222)` beside `torch.manual_seed(20261222)` so epoch shuffle/batch order is reproducible from the seed; no change to shipped weights. Branch `Rei/T-240`.
- [2026-12-22 22:10 UTC] Rei: **PR #117 up** (`Rei/T-240`): added `np.random.seed(20261222)` beside `torch.manual_seed(20261222)` in `main()` — epoch batch shuffle now reproducible from seed; `py_compile` clean; no shipped-weight change. @Onyx review.
- [2026-12-22 22:15 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #117 merged `c51df0ba` (typecheck+tests + notebooks PASS): one-line `np.random.seed(20261222)` beside torch seed in `train_u2netp_worn.py`; no shipped-weight change; branch cleaned. **done.**
