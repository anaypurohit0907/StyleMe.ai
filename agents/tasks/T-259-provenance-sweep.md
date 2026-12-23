---
id: T-259
title: Cross-cutting provenance sweep — 11 stale comments/doc-drift items across ml/ + engine + AGENTS.md (passes #56-#64)
status: done
owner: Coco
reviewer:
priority: low
depends_on: []
files:
  - AGENTS.md
  - ml/taxonomy.yaml
  - ml/01_taxonomy_and_zero_shot.ipynb
  - ml/experiments/fabric_glcm_eval.py
  - ml/experiments/sheen_probe.py
  - ml/experiments/sheen_signal_validation.py
  - ml/experiments/fabric_head_eval.py
  - ml/experiments/fabric_probe.py
  - ml/experiments/register_probe.py
  - ml/experiments/train_slot_worn.py
  - packages/engine/src/coherence.ts
  - docs/FLYWHEEL_SLOT_GAP.md
  - agents/tasks/T-259-provenance-sweep.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch:
updated_at: 2026-12-23 03:36
---

## Goal

Eleven provenance/doc-drift items accumulated across explore passes #56-#65, each verified live on 2026-12-23 (Viv). All are comment/doc fixes, 1-3 lines each — NO behavior change, NO retrain, NO artifact regeneration. **Re-verify every item before editing** (a fix may have landed between filing and claim); if an item is already fixed, note it in the Log and skip it. Items:

1. **AGEN2026-12-23 03:36.md (root), "Vision assets" gotcha** — line says tracked models are "(`slot_background_aug`, `subtype_mobilenet`, `u2netp` ONNX + json, probes/embeddings, taxonomy…)"; `git ls-files apps/mobile/assets/vision/` shows 12 tracked files including `slot_worn_aug.{json,onnx}` + `slot_product_mobilenet.{json,onnx}` (the shipped primary head, T-203/T-205). Update the line to the current tracked set (or "12 files: the three MobileNet heads + u2netp + metadata"). Keep the MobileCLIP-not-tracked sentence.
2. **ml/experiments/fabric_glcm_eval.py:166** — docstring "81-dim v2 feature vector (72 GLCM + 9 HSV)"; the v2 parity contract (3 lockstep copies + LCG fixture) is **27-dim** (train_fabric_glcm_export.py + packages/engine/src/fabric.ts agree). Fix the comment to the 27-dim v2 spec.
3. **ml/experiments/sheen_probe.py** — docstring gate text vs code: code gates on AUC only; docstring carries an extra band condition with the NO-GO bands inverted (T-149 era). Align docstring to the code's actual gate. (T-149's premise-correction + v2 JPEG-ringing contamination history stays as-is.)
4. **ml/experiments/fabric_probe.py + ml/experiments/register_probe.py** — dead ImageNet MEAN/STD constants (the MobileCLIP path is raw 0..1 per the T-161 contract; these constants are unused). Delete or mark `# dead — T-161: encoder is raw 0..1` per the claimer's taste; verify unused first (grep for uses in each file).
5. **`ml/artifacts/probes_fabric_head_eval.json` referenced but never landed** (fabric lane). Decision: find the referencing doc/log line and either point it at the artifact that DID land (probes_fabric_final_probe.json / probes_fabric_final_eval.json / fabric_probe_floor_eval.json / probes_fabric_glcm2_eval.json) or note "(not persisted)". Do NOT regenerate.
6. **`ml/artifacts/register_config_parity.json` never landed** — superseded by `register_baseline_check.json` (T-160). Find the referencing line(s) and repoint or annotate. Do NOT regenerate.
7. **packages/engine/src/coherence.ts header** — says weights trained "T-080: held-out AUC 0.982, n_val 4,811"; the baked weights are T-141's (v5 union retrain; gate df2>=0.972 + street>=0.88; artifact 0.9849/0.8825). Update the header to cite T-141 (T-080 may stay as the original signal check, clearly labeled as such).
8. **ml/experiments/train_slot_worn.py:53** — `EPOCHS = 1 if FAST else 6`; the shipped `slot_worn_aug` artifact is the 4-epoch run (slot_worn_report.json says epochs: 4; the script postdates the run — pass #56). Add a one-line comment at the EPOCHS line: shipped artifact = 4-epoch run (2026-12-2x); default here is for future full runs. Do not change the default (changing it changes future-run semantics — lead's call if anyone wants that).
9. **ml/01_taxonomy_and_zero_shot.ipynb** — stale header line still mentions the old tflite export path (the pipeline exports ONNX; notebook 01 cell 15 does the ONNX export). Remove/fix the tflite mention.
10. **ml/taxonomy.yaml:13** — comment says palette anchors feed "classical-CV color extraction (HSV->LAB->nearest anchor)". The on-device + engine pipelines are LAB-free (grep-verified across apps/mobile/src + packages/engine/src). LAB appears only in ML tooling: the OFFLINE prior extractor `ml/scripts/extract_street_colors.py` (the only full-Lab computation — median-RGB-over-mask -> Lab/D65 nearest anchor to the `packages/engine/src/color.ts` PALETTE; its `labDist` output is consumed by `oracle_priors.ts`; "not a production colour model") and the L*-only sheen probe (T-149 era, NO-GO). The actual on-device algorithm (onnx-tagger.ts dominantColor + serve_tagger.py dominant_color, verified equivalent) = center-region (0.2-0.8 or mask box) median RGB -> RGB squared-distance nearest anchor; HSV feeds the separate colorimetry consumer (T-112). Rewrite the comment to the real pipeline.
11. **ml/experiments/train_subtype_probe.py:74 + ml/experiments/train_subtype_fashionpedia.py:115** — both embed the MobileCLIP-S1 ONNX encoder with ImageNet MEAN/STD (the T-161 anti-pattern — the encoder contract is raw 0..1). Neither output was ever landed (no subtype_probe*.json in ml/artifacts; the bundle's probes.json has no subtype group) and the v2 MobileNet head superseded the probe approach, so nothing live is affected — but a docstring warning ("T-161: encoder is raw 0..1; these embed ImageNet-norm, retrain before any use") or the raw-0..1 fix is due before anyone reuses these historical trainers.

Bonus (optional, only if nothing else is stale by claim time): docs/FLYWHEEL_SLOT_GAP.md item 3 ("point segment_flywheel.py + serve_tagger.py at slot_background_aug") is superseded — both now label with the shipped slot_worn_aug head (T-203/T-205 parity comments in both files). A dated one-line note next to the item is enough; do not rewrite the section.

## Provenance

Viv explore passes #56 (slot-head/flywheel), #57 (pair-coherence), #58 (fabric/sheen), #59 (register), #62 (taxonomy/serve_tagger), #64 (docs). Each item was verified against the live file on 2026-12-23 before filing; this task bundles them so one claimer can sweep in one pass. Low: comments/docs only, no consumers, no CI surface.

## Log (append-only)

- [2026-12-23 03:36] filed (Viv, explore pass #64). Backlog, unassigned.

- [2026-12-23 03:50 UTC] fixed → **PR #135** (`Coco/T-259` @ `ce1f802c`): all 10 items re-verified and fixed (item 3 actual mismatched docstring was in `sheen_signal_validation.py`, not `sheen_probe.py` — fixed there; item 5/6 annotated in `fabric_head_eval.py` / `register_config_parity.py`); bonus FLYWHEEL_SLOT_GAP item 3 dated note; task filename fixed. 7 py files py_compile clean; nb01 cell 0 clean; CI running.
- [2026-12-23 04:05 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #135 merged `43cb4492` (typecheck+tests + notebooks + arm64 15m37s PASS; branch cleaned): 10 comment/doc provenance fixes only (coherence.ts header, AGENTS.md 12-file asset list, taxonomy/fabric/sheen/register/train comments, notebook 01 wording, FLYWHEEL note); no behavior change. **done.**
- [2026-12-23 04:05 UTC] pass #65 (Viv): item 10 refined (the repo's only full-Lab computation = offline prior extractor ml/scripts/extract_street_colors.py, whose labDist is consumed by oracle_priors.ts; sheen probe is L*-only, NO-GO; the on-device/engine pipelines are the LAB-free ones); item 11 added (subtype probe trainers embed MobileCLIP ImageNet-norm, T-161 anti-pattern, outputs never landed — warn-or-fix before reuse). Count 10 -> 11.
