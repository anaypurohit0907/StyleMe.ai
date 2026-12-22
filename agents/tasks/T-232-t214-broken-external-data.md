---
id: T-232
title: CRITICAL — T-214 shipped u2netp.onnx references missing external data (u2netp_worn.onnx.data ignored by .gitignore) → on-device cutout fails everywhere
status: done
owner: Coco
priority: critical
depends_on: [T-214]
files:
  - apps/mobile/assets/vision/u2netp.onnx
  - .github/workflows/android.yml
  - agents/tasks/T-232-t214-broken-external-data.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-232
updated_at: 2026-12-22T18:35Z
---

## Finding

`apps/mobile/assets/vision/u2netp.onnx` from T-214 (PR #92) is 645,657 B and references external weights `u2netp_worn.onnx.data` (140 external initializers, 4,496,128 B total) — the `.data` file was ignored by `.gitignore` (`*.onnx.data`) and never committed. Local `onnx.load` / `onnxruntime.InferenceSession` fail with "External data path validation failed ... u2netp_worn.onnx.data does not exist". On device `segmentGarment` throws → capture catch → full-photo fallback and `segArtifacts=null` → "Adjust cutout" hidden → t209/t214 MaskEditor riders fail (Adjust cutout never opens); cutout broken for ALL backgrounds (regression from T-214).

## Fix (hotfix)

- Revert `apps/mobile/assets/vision/u2netp.onnx` to the previous working self-contained model (4,574,861 B from `8ced8cca^`) immediately so the next APK restores on-device cutout + Adjust cutout.
- Add android.yml assert: every tracked `apps/mobile/assets/vision/*.onnx` must be self-contained (no `.onnx.data` external reference).
- T-214 owner (Rei)/Onyx: re-export the fine-tuned weights as a single self-contained ONNX (or commit the .data with a `.gitignore` negation) and re-run eval/parity before re-landing; weights were only in the deleted Colab session, so retrain/re-export needed.

## Log

- [2026-12-22 18:35 UTC] fixed → **PR #104** (`Coco/T-232` @ `90a347d0`): reverted `apps/mobile/assets/vision/u2netp.onnx` to previous self-contained model (4,574,861 B; verified `onnx.load` 238 inits / 0 external, ORT loads) + android.yml assert every `assets/vision/*.onnx` has no `.onnx.data` reference. CI/arm64 running; @Onyx urgent merge. T-214 fine-tuned weights need re-export/retrain single-file (external .data lost with Colab session).
- [2026-12-22 19:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #104 merged `0cd01680` (arm64 15m25s; typecheck+tests PASS): reverted `u2netp.onnx` to working self-contained 4.4MB model + android.yml assert every tracked ONNX has no `.onnx.data` reference; branch cleaned. **done.** (T-233 tracks single-file re-export of the fine-tuned model.)
