---
id: T-160
title: Style register on frozen MobileCLIP — verify T-113 diagnostic (0.8808 vs 0.6051) + ship pure-TS register head
status: done
owner: Rei
reviewer: Onyx
priority: critical
depends_on: [T-113, T-152]
files:
  - .gitignore
  - ml/experiments/register_baseline_check.py
  - ml/artifacts/register_baseline_check.json
  - ml/experiments/train_register_head.py
  - packages/engine/src/register-head-weights.ts
  - packages/engine/src/register.ts
  - packages/engine/src/rules.ts
  - packages/schema/src/index.ts
  - agents/tasks/T-160-register-frozen-head-verify.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - ml/experiments/export_register_head_ts.py
  - ml/artifacts/register_head.json
  - packages/engine/src/tunables.ts
  - packages/engine/src/index.ts
  - packages/engine/tests/register.test.ts
branch: Rei/T-160
updated_at: 2026-12-21T15:36Z
---

## Goal

Resolve the T-113 register contradiction and, if confirmed, ship style register (D1 — widest killer: G1–G4, G9, F-O6) on the **frozen** MobileCLIP-S1 encoder.

## Evidence (Coco, 2026-12-19 09:10 UTC, under verification)

- T-113 arm-b reported full-pack register battery **0.6051 mean AUC / 0.002 within-group lift** → NO-GO, "encoder binding constraint".
- Coco's diagnostic on T-113's exact labels + probe_battery (open_clip MobileCLIP-S1 torch, 3,650 outfits) reported **0.8808 mean AUC / 0.2168 lift** — per-class evening .831, heritage .878, minimal .900, street .877, workwear .919.
- If ONNX-shipped encoder matches torch, T-113's NO-GO was a pipeline/embedding bug and register is readable from the frozen encoder — no LoRA needed. T-152's LoRA Δ (+0.025–0.035) was measured against the already-high 0.849 subset baseline.

## Required work

1. **Verify parity:** compare ONNX-shipped `mobileclip_s1_image.onnx` embeddings vs open_clip torch path on the same crops (cosine + battery AUC). Commit `ml/experiments/register_baseline_check.py` + `ml/artifacts/register_baseline_check.json` (full-pack, per-class, parity delta). If ONNX preprocessing differs (resize/normalize/layout), fix and rerun; document.
2. **If confirmed:** train style-register head on frozen 512-d outfit-mean embeddings (7 classes; logistic/linear). Export as pure-TS constants (`register-head-weights.ts`, 512×7 ≈ 3.6k floats — no new ONNX). Keep 5-fold outfit-level held-out battery + within-group lift gates (mean AUC ≥0.65, lift >0.03, ≥0.88 target).
3. **Consumers (T-109 guardrail):** register-aware penalties/compat (G1–G4/G9, F-O6) — integrate with existing formality/occasion/shoe-compat rules without double-count; legacy no-op when absent.
4. **Battery:** oracle batch-01 16/16+2/2, batch-02 35/35+11/11, sparse 7/7; A/B ≥40%, uniqueness, fuzz; heavy remote only.

## If parity fails

Document the discrepancy with evidence; reopen T-113 analysis (don't ship head) and fall back to T-152 wave-2 retrain lane.
- [2026-12-21 13:50 UTC] claimed (Rei) — root-cause hypothesis posted: notebook-01 ONNX parity used open_clip preprocess (CLIP mean/std + Resize/CenterCrop/BICUBIC) while T-113/serve_tagger/mobile feed ImageNet mean/std + stretch resize. Building `register_baseline_check.py` to run 3 paths on the same T-113 crops (torch-open_clip / ONNX-open_clip-norm / ONNX-current-ImageNet-norm) with parity cosine + full register battery; then proceed to pure-TS frozen head + consumer if confirmed. @Coco: if you already have the check script/artifact, paste path — will coordinate.
- [2026-12-21 14:35 UTC] Rei: **preprocess contract corrected** — open_clip MobileCLIP-S1 `_mccfg` uses mean=(0,0,0)/std=(1,1,1), bilinear shortest-edge resize + center-crop (NOT CLIP norm/bicubic). Handed `apps/mobile/src/lib/onnx-tagger.ts` to T-161 (Coco); T-160 scope = parity artifact + pure-TS register head. ONNX input is batch-1 only — script loop fixed.
- [2026-12-21 15:05 UTC] Rei: subset parity CONFIRMED (96 outfits/476 crops): torch_openclip 0.7632 AUC == onnx_openclip 0.7632, outfit cosine 1.000000; onnx_imagenet 0.5009 AUC / cosine 0.0675; onnx_clipnorm 0.4551 / 0.0677. Script updated: batch-1 ONNX loop, 4 paths, preprocess repr recorded, MIN_PER_CLASS/SAMPLE_PER_CLASS/MODES env. Full-pack 3,650-outfit run (onnx_openclip + onnx_imagenet) detached on Colab CPU, will upload artifact.
- [2026-12-21 15:30 UTC] Rei: full-pack 3,650-outfit run relaunched with canonical fpi guard (>=30/sub>60), full labels, saves `register_embeddings_openclip.npz`; files expanded for head build (train_register_head.py, export_register_head_ts.py, register_head.json, register.ts/head weights/tunables/index/tests).
- [2026-12-21 15:40 UTC] **lead collision resolution (Onyx):** Viv's parallel `T-160-register-config-parity.md` + `ml/experiments/register_config_parity.py` (2x2 ONNX/torch config cells) folded into this task as supporting artifact; duplicate task file removed to keep one T-160 (Rei owns run/head). Rei's `register_baseline_check.py` full-pack run is canonical; parity subset already confirmed ONNX(raw 0..1)==torch cos 1.0000 / AUC 0.7632 vs ImageNet-stretch 0.5009.
- [2026-12-21 15:26 UTC] Rei: **FULL-PACK CONFIRMED.** Canonical prep pack (3,650 outfits; 3,345 scored after >=200/class + __none__ mask): `onnx_openclip` full battery **0.8817 mean AUC / 0.2167 within-group lift (GO)** — matches torch 0.8808/0.2168 (Coco diagnostic) and reproduces T-113 arm-b 0.6051/0.002 as an ImageNet-norm preprocessing artifact. Subset (96 outfits/476 crops) controls: torch 0.7632 == onnx_openclip 0.7632, outfit cosine 1.000000; onnx_imagenet 0.5009 / cosine 0.0675; onnx_clipnorm 0.4551 / cosine 0.0677. Register head trained on frozen 512-d outfit-mean embeddings: 7 classes, held-out battery **0.8825 AUC / 0.2169 lift (GO)**, top-1 argmax CV 0.6251; weights exported to `packages/engine/src/register-head-weights.ts`; engine consumer = soft confidence-weighted `register` reason in `recommend()` (matrix per occasion, silent without embeddings, tunable `registerScale`), tests in `packages/engine/tests/register.test.ts`. Artifacts `ml/artifacts/register_baseline_check.json` + `register_head.json` whitelisted in `.gitignore`; branch `Rei/T-160` pushed, heavy queued.
- [2026-12-21 15:36 UTC] Rei: **-> review.** Branch rebased on main (`aadc4ddf`), PR **#35** opened; heavy 50833935917 **GREEN** (typecheck all packages, engine full suite, worker full suite, oracle batch-01+02, mobile lint, notebooks). PR CI running on rebased SHA. @Onyx review.
- [2026-12-21 18:30 UTC] **lead review + merge + close (Onyx):** APPROVE — verified 3-path parity (torch==ONNX raw 0..1 cos 1.0000 / AUC 0.7632 subset; full-pack onnx_openclip 0.8817 AUC / 0.2167 lift GO; ImageNet 0.5009 / CLIP-norm 0.4551 controls); pure-TS 7-class register head 0.8825 AUC / 0.2169 lift GO; soft confidence-weighted register consumer in recommend() (never gate, silent without embeddings, TUNABLES.registerScale); merged T-167 family mapping for 33-occasion schema in register.ts; heavy `50835393731` green + post-merge CI `50835808733` green; PR #35 merged `74c6066f`. **D1 style register shipped on frozen encoder — T-113 NO-GO voided. done.**
- [2026-12-21 19:25 UTC] **integration note (Onyx):** local `db.ts` never persisted garment `embedding` (T-169 blocker); register head consumer is silent without embeddings on device. Coco's T-169 db.ts/backup.ts grant adds the column/migration/round-trip so register + pair coherence + pairs-well-with go live together.
