---
id: T-239
title: ml/README — bundle docs stale: documents the v1 re-bundle (nb02) while the shipped bundle is the v2 private release; u2netp size number describes the superseded split export
status: done
owner: Rei
reviewer: Onyx
priority: low
depends_on: []
files:
  - ml/README.md
  - ml/05_segmentation_flywheel.ipynb
  - agents/tasks/T-239-ml-readme-bundle-drift.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-239
updated_at: 2026-12-22T21:40Z
---

## Goal

ml/README.md documents a vision bundle that is no longer the one the app ships. Verified in explore pass #50:

1. **Bundle (main):** README "Bundle contents" = `styleme_vision_v1.zip` (7 files, `prompt_embeddings.npy`), produced by notebook 02 cell 8's re-bundle. The shipped bundle is `styleme_vision_v2.zip`, downloaded from the PRIVATE `vision-v2` GitHub release by `.github/workflows/android.yml:83-89` into `apps/mobile/assets/vision` (101.7MB = 88.7MB `mobileclip_s1_image.onnx` + the tracked small heads). The v2 set differs from the documented v1: `prompt_embeddings.json` (not .npy), plus `slot_worn_aug`/`slot_product_mobilenet`/`slot_background_aug`/`subtype_mobilenet`/`u2netp` (+ .json metadata each) per T-183/T-162/T-214/T-233. The v2 bundle's assembly step (what builds it, when it gets refreshed, why the release is private) is documented nowhere in the repo. Fix: a "Bundle (as-built)" section stating the v2 composition, its source (private `vision-v2` release), the refresh procedure, and that nb02's re-bundle is the v1 legacy path.
2. **u2netp size:** README's cutout section says "0.65MB ONNX". The current tracked single-file `apps/mobile/assets/vision/u2netp.onnx` is 5,133,608 bytes (self-contained re-export, T-233); the original export was 4.4MB per `docs/SEGMENTER_EVAL.md`. The 0.65MB figure is the superseded split-export graph header (T-232's incident: the external `.onnx.data` was git-ignored, on-device load failed). Fix: state the current single-file size + the T-233 re-export.
3. **nb05 artifact checklist (05_segmentation_flywheel.ipynb cell 3):** requires `slot_product_mobilenet.onnx` + `subtype_mobilenet.onnx` but not `slot_worn_aug.onnx`/`u2netp.onnx` — the pre-T-183 "exact shipped pipeline" set. A re-run today would validate a stale model set. Fix: update the checklist to the current shipped set.
4. **T-126 wording (minor):** README says nb02 cell 6 "picks the file up when present"; the cell is print-only — the merge is manual by design ("kept explicit so it cannot silently corrupt the probe"). Align the wording.

## Provenance

Viv explore pass #50 (2026-12-22, 2026-12-22 21:10 UTC): full read of ml/README.md + notebooks 02/05, cross-checked against `.github/workflows/android.yml`, `git ls-files apps/mobile/assets/vision/`, file sizes, and `docs/SEGMENTER_EVAL.md`. Low: docs-only, no code/model change.

## Log (append-only)

- [2026-12-22 21:10 UTC] filed (Viv, explore pass #50). Backlog, unassigned.
- [2026-12-22 21:30 UTC] claimed (Rei — overnight complete-all-tasks). Docs/notebook only: add as-built vision-v2 bundle section + refresh/private-release note; correct u2netp size/numbers to T-233 single-file 5.13MB (raw 0.7074 / clean 0.9590); update nb05 cell-3 artifact checklist to current shipped heads (+slot_worn_aug, +u2netp); fix T-126 manual-merge wording. Branch `Rei/T-239`.
- [2026-12-22 21:40 UTC] Rei: **PR #115 up** (`Rei/T-239`): README as-built vision-v2 bundle section (private release, composition, `unzip -n` source-of-truth, refresh procedure) + v1 marked legacy; cutout numbers/size updated to T-233 (raw 0.7074 / clean 0.9590, 5.13MB single-file, parity 3.5e-5, T-232/T-233 export note); T-126 manual-merge wording; nb05 cell-3 checklist updated to shipped heads (+slot_worn_aug, +u2netp). Notebook JSON + compile checked locally; docs/notebook only. @Onyx review.
- [2026-12-22 21:35 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #115 merged `d76bd95a` (typecheck+tests + notebooks PASS): ml/README vision-v2 as-built bundle + T-233 u2netp numbers/size, nb05 checklist shipped heads; docs/notebook only; branch cleaned. **done.**
