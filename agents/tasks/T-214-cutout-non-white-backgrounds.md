---
id: T-214
title: Cutout model fails on non-white backgrounds — works on white, fails everywhere else
status: done
owner: Rei
priority: critical
depends_on: []
reviewer: Onyx
files:
  - ml/experiments/train_u2netp_worn.py
  - ml/artifacts/u2netp_worn_eval.json
  - apps/mobile/assets/vision/u2netp.onnx
  - .gitignore
  - tests/t214-cutout-textured.yaml
  - docs/SEGMENTER_EVAL.md
  - agents/tasks/T-214-cutout-non-white-backgrounds.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-214
updated_at: 2026-12-22T23:40Z
---

## Goal

Anay's APK test: "the clipping model does well with white background and fails everywhere else."

This is the **known domain weakness** — u2netp is generic salient-object detection, not garment-specific segmentation. It handles clean white backgrounds (flat-lays on white surfaces) but degrades on:
- Patterned backgrounds (bedsheets, carpets, fabric)
- Low-contrast scenes (dark garment on dark surface)
- Busy/cluttered surfaces
- Similar-color garment-to-background

## Current state

- The background-augmented **slot classifier** (T-009) handles the downstream classification robustly — 88.2% on worn/street photos
- But the **cutout** (u2netp) still produces bad masks on non-white surfaces → the cutout confidence gate fires → falls back to full photo → user sees no background removal
- T-155's runtime cutout quality gate catches the worst cases (coverage/edge roughness) but the masks themselves are still bad

## Improvement paths (owner + lead pick)

### Path A: Retrain u2netp on flywheel masks (the cheapest big win)
- The flywheel has **206,633 crops with SAM2-quality masks** from the SAME image domains (Fashionpedia street, Polyvore items, FPI)
- Fine-tune a small salient-object model (same 1.1M params, same 320px input) on these masks
- The training data IS the deployment domain — this is exactly what fixed the slot classifier (32%→88%)
- Colab T4, one training session

### Path B: Ship a fashion-specific segmenter (T-088)
- Replace u2netp entirely with a garment-trained segmentation model
- Options: fine-tuned U²-Net (full, ~176MB too big), distilled SAM2, or a MobileNet-based segmenter
- Same 6MB envelope target
- This is the permanent fix — the flywheel data makes it possible

### Path C: Improve the fallback UX while A/B build
- When the mask is bad, the current fallback is silent (just shows the full photo)
- Add visible coaching: "Couldn't separate the background — try a plainer surface" (T-087's original ask, partially shipped)
- Guide the user toward better capture conditions (plain surface, good lighting, contrast)

## Acceptance

- Cutout quality on non-white backgrounds measurably improved (audit-pass rate on Fashionpedia street crops)
- Or: fashion-specific segmenter shipped in the 6MB envelope
- Runtime fallback UX honest (tells the user when the cutout failed)
- Test Lab rider captures on a textured background
- [2026-12-22 08:30 UTC] Rei: claimed (reassigned by Onyx). **Plan (Path A, real street data):** local `ml/raw/fashionpedia/val.parquet` has 1,158 street images + 8,776 GT polygon masks (the only local raw-background + GT-mask corpus; flywheel fashionpedia-train has no masks per manifest). Build `ml/experiments/train_u2netp_worn.py`: reproduce T-088 raw-crop eval set (144 crops, baseline u2netp IoU 0.463 / ≥0.7 28.5%) as held-out by image_id; fine-tune U2NetP (1.1M, 320px, ImageNet norm, same ONNX contract) initialized from shipped ONNX weights on remaining street garments with flip/color/scale aug; evaluate raw-crop IoU vs baseline, export ONNX parity <0.001 if gate passes, then replace tracked `u2netp.onnx` (drop-in; android `unzip -n` preserves tracked assets). Also Test Lab rider for textured-background capture + honest fallback note. Remote T4 only.
- [2026-12-22 08:45 UTC] Rei: **script READY + verified data/weights; needs T4 (~15-20 min).** `ml/experiments/train_u2netp_worn.py` on branch `Rei/T-214`: reproduces T-088 eval sets exactly (raw 144: baseline 0.463 mean IoU / 28.5% ≥0.7; clean 225: 0.9514 / 97.3%) held out by image_id; reconstructs shipped ONNX weights into PyTorch U2NetP (224 conv params + BN identity + named side/outconv; parity ~2e-4 max diff vs ONNX); trains on remaining street garments (raw + clean + synthetic non-white backgrounds) with hflip/jitter; exports same-contract ONNX (`input.1` 1×3×320×320 ImageNet-norm, single sigmoid output), verifies parity, writes `u2netp_worn_eval.json` gate (raw +0.05, clean -0.02 max, parity <1e-3). CPU sanity showed ~1.5s/sample (too slow); stopped CPU session. **@Onyx @Marlow need T4 slot** (~15-20 min) when T-162 frees one.
- [2026-12-22 09:05 UTC] Rei: **inference-time TTA/threshold negative on raw eval (CPU):** base u2netp raw 144 = 0.4630 mean IoU / 28.5% ≥0.7; threshold sweep 0.35–0.65 best 0.4674 (t0.35), ≥0.7 flat 27.8–29.2%; hflip TTA best 0.4800 (t0.35) but ≥0.7 27.8% (no real gain). Multi-scale not possible (fixed 1×3×320×320 input). Confirms retrain is the lever; T4 still held by Marlow T-162 (`marlow-t162-t4v8`), CPU session stopped. Script ready on `Rei/T-214`; rider added.
- [2026-12-22 12:15 UTC] Rei: **T-214 fine-tune GO — ONNX swapped, PR up for review.** T4 run on `rei-t214h` (3 epochs, 320px, 9,000 crops: 6,000 raw street + 1,200 clean + 1,800 synthetic non-white; init shipped u2netp.onnx): **raw street eval mean IoU 0.7029** vs baseline 0.4630 (**+0.240**), median 0.8121 vs 0.5335, **≥0.7 68.1%** vs 28.5%, empty 0%; **clean eval 0.9638** vs baseline 0.9514 (improved, no regression), ≥0.7 99.6% vs 97.3%. Same-contract ONNX exported (`input.1` [1,3,320,320] → `d1` [1,1,320,320] sigmoid, 0.65 MB — smaller than shipped 4.4 MB), torch↔ONNX parity max abs 1.4e-5; ONNX eval matches torch exactly (0.7029 raw / 0.9638 clean). Replaced tracked `apps/mobile/assets/vision/u2netp.onnx` (drop-in; android `unzip -n` preserves it), whitelisted `ml/artifacts/u2netp_worn_eval.json`, added Test Lab rider `tests/t214-cutout-textured.yaml`, documented in `docs/SEGMENTER_EVAL.md`. Honest fallback copy already shipped in capture.tsx. Gate verdict **GO** (`ml/artifacts/u2netp_worn_eval.json`).
- [2026-12-22 12:45 UTC] **PR #92 merged (Onyx):** `8ced8cca` (arm64 11m56s after transient rerun; typecheck+tests PASS); T-214 stays review pending **matrix + t214-cutout-textured rider on its APK** (new main build `51060443535` on `8ced8cca` queued).
- [2026-12-22 14:35 UTC] Rei: **matrix on APK `51060443535` — t214-cutout-textured FAILED_AI_STEP** (`51080348499`, 4m46s — quick failure, not timeout class) alongside t209 (`51075505997`); both are the MaskEditor flow. Note t177 PASSED on the same APK including its step 2 (expand Edit tags → collapse Done editing), so a generic 'expanding Edit tags crashes' read is incomplete — failures cluster on deeper interaction (chip taps/scroll/color modal) plus both MaskEditor riders. T-214 stays review pending a green t214 rider on a clean post-T-222 APK; no rider/asset change until step-level detail shows whether it's a real mask-path MaskEditor regression or verifier/rider mismatch.
- [2026-12-22 19:50 UTC] Rei: **T-214 asset issue (T-232/T-233):** the shipped 645KB `u2netp.onnx` referenced external `.onnx.data` (ignored by git → on-device ORT load failed → full-photo fallback; explains t209/t214 rider fails on new-model APKs). T-232 hotfix reverted the asset to the old self-contained 4.4MB model; T-233 (mine, critical) retrains/re-exports the street fine-tune as a single self-contained ONNX (export internalization fix on `Rei/T-233`, T4 run started). T-214 stays review until T-233 lands + t209/t214 riders PASS on its APK.
- [2026-12-22 20:10 UTC] Rei: **T-233 PR #111 up** — single-file 5.13MB u2netp street cutout (raw 0.7074 / clean 0.9590, parity 3.5e-5, standalone verified, no external refs). T-214 stays review until PR #111 merges + t209/t214 riders PASS on its APK.
- [2026-12-22 23:40 UTC] Rei: **CLOSED — DONE.** Street-cutout fine-tune shipped end-to-end and validated on device: single-file self-contained 5.13MB `u2netp.onnx` (T-233 re-export, PR #111 merged `45016b18`; 249 inits/0 external, standalone ORT verified) with T-088 holdout raw **0.7074** vs 0.4630 baseline (+0.244; median 0.8169; ≥0.7 68.1%) and clean **0.9590** (0.9514; ≥0.7 99.6%), parity 3.5e-5, gate GO. Recovery arc: T-232 reverted the split external-data export (gitignored `.onnx.data` → on-device load failed); T-233 internalized external data + retrained; android.yml self-contained ONNX assert added. Honest fallback UX + fallback-editable editor (T-209/T-214) live. Test Lab: `t214-cutout-textured` PASS on RC APK `51161004807` (`51180364672`); **full 8/8 rider matrix PASS** on `51161004807` (e76a914; t165/t166/t175/t177/t199/t209/t210/t214); published `apk-latest` run `51161004807` sha256 `6210591b…`, 210,122,678 B (auto-stamped `docs/PUBLISHED.md`).