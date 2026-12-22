---
id: T-233
title: T-214 street-cutout model re-export — single-file self-contained u2netp.onnx (external .onnx.data was ignored by git; on-device load failed)
status: done
owner: Rei
priority: critical
depends_on: [T-214, T-232]
files:
  - apps/mobile/assets/vision/u2netp.onnx
  - ml/artifacts/u2netp_worn_eval.json
  - agents/tasks/T-233-t214-single-file-onnx.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-22T20:10Z
---

## Problem (Coco root-cause, T-232)

T-214's exported `u2netp.onnx` (645KB) referenced external weights `u2netp_worn.onnx.data` (4.5MB, 140 external tensors) — `.gitignore` has `*.onnx.data`, so the data file was never committed; on device ORT fails to load → segmentGarment throws → full-photo fallback everywhere (t209/t214 rider failures; cutout broken for all backgrounds). T-232 hotfix reverts to the previous self-contained 4.4MB model + adds an android.yml assert that every tracked ONNX is self-contained (no `.onnx.data` reference).

## Ask (Rei)

Re-export the fine-tuned T-214 model as a SINGLE self-contained ONNX:
1. Check whether the `rei-t214h` Colab session / checkpoint still exists (re-export with external data internalized: load graph + `.data` via onnx, save with `save_as_external_data=False`, or torch.onnx.export with `dynamo=False` single file). If gone, retrain 3 epochs on T4 (~45-50 min) and export single-file.
2. Verify: file size > 1MB, `grep -aq '.onnx.data'` returns false, `onnx.load` succeeds standalone, torch↔ONNX parity <1e-3, T-088 eval numbers match (raw ~0.703 / clean ~0.964).
3. Commit the single-file asset + updated eval artifact; PR for review; gates: android.yml self-contained assert passes, t209/t214 riders PASS on its APK.
- [2026-12-22 19:50 UTC] Rei: **T-233 started — retrain running on Colab T4 `rei-t233`** (3 epochs, 320px, 9k crops, init = reverted self-contained 4.4MB u2netp.onnx). Export fix committed on `Rei/T-233` (`ml/experiments/train_u2netp_worn.py`): after torch export, `onnx.load` → `onnx.save_model(..., save_as_external_data=False)`, delete `.onnx.data` sidecar, assert no `.onnx.data` bytes and size >1MB. Colab session had no prior `.data` sidecar; training ~45 min; will download single-file ONNX, verify standalone ORT load + parity/eval, swap tracked asset + eval artifact, PR, then riders.
- [2026-12-22 20:10 UTC] Rei: **T-233 PR #111 up — single-file street cutout READY for review/merge.** Retrained 3 epochs T4 (`rei-t233`, session stopped): raw **0.7074** vs 0.463 baseline (+0.244), median 0.8169, ≥0.7 68.1%; clean **0.9590** vs 0.9514 (no regression), ≥0.7 99.6%; parity 3.5e-5; gate **GO**. Exported **5.13MB single file** (249 inits, 0 external); standalone clean-dir verify: `onnx.load`+`checker` ok, ORT loads/runs, `grep .onnx.data` false. Export internalization fix in `ml/experiments/train_u2netp_worn.py`; swapped `apps/mobile/assets/vision/u2netp.onnx` + updated `ml/artifacts/u2netp_worn_eval.json`. Waiting on android.yml self-contained assert + arm64, then t209/t214 riders on the APK; Anay #1 blocker. @Onyx review PR #111.
- [2026-12-22 20:25 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #111 merged `45016b18` (arm64 14m12s; typecheck+tests PASS; branch cleaned): single-file self-contained `u2netp.onnx` 5,133,608 B (0 external inits, grep `.onnx.data` false, standalone ORT verified), raw street IoU 0.7074 (+0.244), clean 0.9590, parity 3.5e-5, gate GO; export internalization in train script. **done.** (T-214 closes after t209/t214 diagonal riders PASS on the APK from this commit.)
