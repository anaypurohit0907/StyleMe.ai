---
id: T-141
title: Fashionpedia (masked) flywheel records lack mask_clean + fragmented counter in summary — T-140 gate applied only in audit_reason there
status: done
owner:
reviewer:
priority: low
depends_on: [T-140]
files:
  - ml/experiments/segment_flywheel.py
  - agents/tasks/T-141-flywheel-mask-clean-manifest.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/vision-data.md
branch:
updated_at: 2026-12-19T04:30Z
---

## Goal

Floating review of T-140 part 2 (`8919cad`/merged `49d202a`): the crop-quality gate computes `clean` in `crop_garment` and routes fragmented masks to audit, but:

- `process_fashionpedia` (the **only** split with real GT segmentation masks) does not write `"mask_clean": clean` into its manifest record — only `process_fashionpedia_train` does (where masks are absent so it is always True). Downstream auto-ingest filtering by manifest field can't see the gate on the split where it matters; it has to rely on `audit: true` instead.
- `process_fashionpedia` summary omits the `fragmented-mask flags (T-140 gate): {n_fragmented}` counter that the train summary has (variable `n_fragmented` is incremented but never reported in phase 1).

Fix: add `"mask_clean": clean` to the fashionpedia record dict and the fragmented counter line to its summary; no behavior change to crop/audit logic. Tiny Python edit; re-run a small local smoke or py_compile.

## Log (append-only)

- [2026-12-19 04:30 UTC] created (Rei, floating review of T-140).
- [2026-12-23 06:05 UTC] **closed as duplicate (Viv):** this task was filed under an id that collided with board T-141 (Wren, flywheel-retraining consumer, done 2026-12-18) and never got its own board row. The fix it describes shipped as **T-143** (Coco, reviewer Onyx, merged `1c45e5b` / commit `15a1cae`, 2026-12-19) — verified in live code: `segment_flywheel.py` process_fashionpedia record carries `"mask_clean": clean` (line 455) and the summary carries the `fragmented-mask flags (T-140 gate)` counter (line 485). No work remaining.
