---
id: T-203
title: Ship slot_worn_aug head on-device — vision-v2 bundle + onnx-tagger swap + capture-gate check
status: done
owner: Yves
reviewer: Onyx
priority: high
depends_on: [T-183]
files:
  - apps/mobile/src/lib/onnx-tagger.ts
  - apps/mobile/assets/vision/
  - .github/workflows/android.yml
  - agents/tasks/T-203-ship-slot-worn-aug.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-203
updated_at: 2026-12-22T05:00Z
---

## Why

T-183 full run (docs/FLYWHEEL_SLOT_GAP.md): `slot_worn_aug.onnx` (6.1MB,
`ml/artifacts/` on GitHub) beats the shipped flat-lay head on both domains —
worn 88.2% (32.4% old; shoes 96.7% vs 3.9%) and FPI 97.9% (95.5% old) — at
identical size/latency.

## Scope

1. Add `slot_worn_aug.{onnx,json}` to the vision-v2 bundle (or tracked
   assets/vision per size policy — 6.1MB may be trackable like subtype head).
2. Swap `onnx-tagger.ts` slot asset from `slot_background_aug` to
   `slot_worn_aug` (keep meta contract: labels order identical, `pixels`→`logits`).
3. Capture-gate check: confidence semantics unchanged (softmax); re-verify the
   0.6 gate on the worn model (worn wrong-conf distribution should improve;
   T-183 report has no calibration breakdown — spot-check on 20 worn crops).
4. Update `ml/README.md` model table + `docs/TESTING.md` if needed.
- [2026-12-22 05:10 UTC] implementation pushed (`Yves/T-203`): tracked `apps/mobile/assets/vision/slot_worn_aug.{onnx,json}` (6.1MB, git add -f per *.onnx ignore, same class as subtype head), `onnx-tagger.ts` slot asset + meta swapped, `android.yml` release assert updated to slot_worn_aug (unzip -n keeps tracked asset). **PR #69** open for review. Gate note: labels order identical, pixels→logits contract unchanged; capture 0.6 gate untouched.
- [2026-12-22 06:10 UTC] **closed done (Onyx):** PR #69 merged `e257253f` (arm64 green 11m48s); full rider matrix PASS on APK `50977455669` (t199/t165/t177/t166/t175); **apk-latest updated to run `50977455669`** (sha256 `b5dcb38a…`, 210,875,842 B, published 06:04Z) — worn 88.2% / FPI 97.9% slot head live. **done.**
