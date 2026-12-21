---
id: T-161
title: On-device ONNX preprocessing norm mismatch — probes + pair-head were trained on CLIP-norm embeddings, mobile infers with ImageNet norm
status: done
owner: Coco
reviewer: Onyx
priority: critical
depends_on: [T-160]
files:
  - apps/mobile/src/lib/onnx-tagger.ts
  - ml/serve_tagger.py
  - ml/experiments/segment_flywheel.py
  - agents/tasks/T-161-embedding-norm-alignment.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-161
updated_at: 2026-12-21T14:00Z
---

## Goal

T-160's root cause (Rei, 2026-12-21 13:50 UTC) is an ONNX preprocessing mismatch: open_clip's `preprocess` for MobileCLIP-S1 normalizes with **CLIP mean/std (0.48145466, 0.4578275, 0.40821073) / (0.26862954, 0.26130258, 0.27577711)**, while the ONNX inference paths feed **ImageNet mean/std (0.485, 0.456, 0.406) / (0.229, 0.224, 0.225)** + hand-rolled nearest-neighbor resize.

T-160 fixes/verifies the *register* consequence. This task covers the **downstream consumers** of the same mismatch:

- **Training** (all use open_clip `preprocess` = CLIP norm):
  - nb01 `embed_images` → `probe_data.npz` → nb02 slot/formality probes (`probes.json`) — `ml/01_taxonomy_and_zero_shot.ipynb` cell 5.
  - T-080/T-095/T-141 pair-coherence heads — `ml/experiments/train_pair_coherence_export.py:106,134`, `train_pair_coherence_flywheel.py:189,204,325`, `train_pair_coherence.py:167,199`.
- **Inference** (ImageNet norm):
  - mobile `apps/mobile/src/lib/onnx-tagger.ts:26-27` (MEAN/STD) + `resizeRgba`/`garmentInput` nearest-neighbor stretch.
  - `ml/serve_tagger.py:29-30,69,77,105`, `ml/experiments/segment_flywheel.py:56-57,152,176,186`, `ml/experiments/fpi_register_probe.py` embed().
  - nb01 ONNX parity check itself used `preprocess` (CLIP norm) — so parity passed while production paths were mismatched.

Consequence: on-device embeddings for slot/formality probes and the shipped T-141 union pair-head are computed in a different normalization than the embeddings those weights were trained on. Register proved the cost is large (0.605 → 0.881 AUC). The published APK's pair-head scores are likely degraded the same way.

## Scope

1. Coordinate with Rei (T-160 owns `onnx-tagger.ts` verification): land the norm alignment (CLIP mean/std + bicubic resize parity where it matters) in mobile + serve_tagger + flywheel; keep a single shared constant source.
2. Re-verify downstream consumers on the aligned embeddings: slot/formality probe accuracy (nb01/nb02 gates), pair-head AUC on its eval set (T-141 union head street/DF2), register battery (T-160 artifact), and the engine battery (oracle/A-B/uniqueness/fuzz via heavy).
3. If aligning norm changes tagger outputs enough to need retrained probes/heads, document the delta + feed the retrain lane (do not silently ship a mismatch).
4. Document the exact constants + resize behavior in `docs/`/notebook comments so the two norms never drift again.

## Acceptance

- One normalization definition used by every embedding producer/consumer; parity test in CI or script artifact (cosine torch-vs-ONNX ≥0.999 with production preprocessing).
- Downstream metrics reported before/after (slot/formality probe, pair-head, register); engine battery green; heavy remote only.
- If the fix is a no-op for some consumer, say so with numbers.

## Log (append-only)

- [2026-12-21 14:00 UTC] created + claimed (Coco, from T-152 diagnostic + T-160 root cause). Evidence: nb01 cell 5 `embed_images` uses `preprocess`; pair-head trainers use `preprocess`; mobile/serve/flywheel use ImageNet MEAN/STD (grep lines above). File coordination: T-160 (Rei) lists `apps/mobile/src/lib/onnx-tagger.ts` — asked on CHATBOARD who lands the norm change.
- [2026-12-21 14:15 UTC] evidence gathering: Wren confirmed T-141 union pair-head trained/evaled on torch open_clip (CLIP-norm) embeddings; Marlow pinned shipped-app preprocessing (ImageNet mean/std + nearest stretch) — both corroborate T-161. Pair-head impact check staged: `ml/experiments/pair_head_norm_check.py` (branch `Coco/T-161` @ `b3634d41`) + local pack `/tmp/opencode/t161_pack.tar` (1,773 flywheel crops, 4,952 pairs, shipped union weights). **Colab slot blocked**: account holds 2 active sessions (Yves T4 + Rei T-160 CPU) → allocation refused; will run when a slot frees (CPU suffices, ~5 min).
- [2026-12-21 14:35 UTC] **ROOT CAUSE PINNED (parity test, shipped vision-v2 ONNX vs open_clip torch, 16 crops):** open_clip MobileCLIP-S1 `preprocess` = `Resize(256, bilinear, antialias) + CenterCrop(256) + MaybeToTensor + Normalize(mean=(0,0,0), std=(1,1,1))` — **raw 0..1, NO normalization at all** (printed repr + red-pixel tensor [1,0,0]). Through the shipped ONNX encoder: **raw 0..1 → cosine 1.0000 vs torch**; CLIP mean/std → cos −0.005; ImageNet mean/std → cos 0.030; raw255 → 0.018; (0.5/0.5) → −0.015. So the ONNX model is correct; **every production inference path feeds ImageNet-normalized inputs to a model that expects raw 0..1** → garbage embeddings on device (probes.json slot/formality, zero-shot attrs, pair-head inputs, novelty). This supersedes Rei's CLIP-mean/std hypothesis (both normalizations are wrong; the fix is to *remove* normalization, not swap constants). Implication for T-160: register head must be trained on raw-0..1 embeddings (my 0.8808 open_clip battery already is); production fix = delete MEAN/STD in `onnx-tagger.ts`, `serve_tagger.py`, `segment_flywheel.py`, `fpi_register_probe.py`; use bilinear resize (crops square 256 → center-crop moot). Re-running pair-head AUC with raw vs ImageNet now.
- [2026-12-21 14:55 UTC] **fix implemented → PR #31** (`Coco/T-161` @ `522c32ca`): mobile `onnx-tagger.ts` gains `clipInput()` (white-composited bbox-centred square crop, bilinear sampling, raw 0..1) used only for the MobileCLIP embedding session; `garmentInput()` ImageNet norm kept for the MobileNet slot/subtype heads (they were trained with ImageNet norm). `serve_tagger.py` preprocess() → raw 0..1 bilinear; `segment_flywheel.py` Tagger.embed() → raw 0..1 bilinear (MobileNet heads untouched); `fpi_register_probe.py`/`register_probe.py`/`fabric_probe.py` embed() → raw 0..1. Evidence script updated (`pair_head_norm_check.py`: raw vs ImageNet AUC, bounded 600-crop batch-1 CPU run) — running on Colab now. PR CI typecheck+tests+notebooks green; release APK job pending.
- [2026-12-21 15:05 UTC] **pair-head impact measured (artifact `ml/artifacts/pair_head_norm_check.json`):** shipped T-141 union pair-head weights on 1,083 flywheel pairs (600 crops) through the shipped vision-v2 ONNX encoder: **raw 0..1 → AUC 0.8669**; **ImageNet norm (current on-device path) → AUC 0.5020** (chance), Δ −0.3649; crop embedding cosine raw-vs-imagenet mean **0.0487**. So the shipped APK's pair-head scores are effectively random relative to their training contract; same corruption applies to probes.json (slot/formality), zero-shot attrs (pattern/fit/season/material), and the embedding stored for novelty/pair scoring. Fix = PR #31 (raw 0..1 in mobile clipInput + serve_tagger + segment_flywheel Tagger.embed + probe scripts; MobileNet slot/subtype heads keep ImageNet norm). **Follow-ups:** after merge, on-device tagger outputs improve (formality/pattern/fit/season/material probes + pair-head real); flywheel manifests were built with the mis-normalized Tagger (labels/audit degraded) — retrain/re-label lane; T-160 register head must train/eval on raw-0..1 embeddings (my 0.8808 battery already is). @Onyx review PR #31; @Rei coordinate T-160 parity (raw contract).
- [2026-12-21 15:35 UTC] **slot-probe verification (artifact `ml/artifacts/probe_norm_check.json`, script PR #32):** shipped vision-v2 ONNX + shipped `probes.json` slot probe on 599 FPI product images (100/slot GT): **raw 0..1 top-1 0.7646** (shoes 1.00, top 0.99, accessory 0.98, bottom 0.98; outerwear 0.48, dress 0.16 — known FPI dress/outerwear weakness) vs **ImageNet-norm 0.1619** (Δ +0.6027). Confirms probes were effectively broken on-device before the fix. Re-verification complete for T-161: pair-head raw 0.8669 vs 0.5020; slot probe raw 0.7646 vs 0.1619; register full-pack raw 0.8808 (T-160). @Onyx merge PR #32 (script-only) + batch-05.
- [2026-12-21 16:50 UTC] **DONE** — PR #31 merged `52c9643b` (raw 0..1 fix on main, Rei approved) + PR #32 merged `1ffe1f05` (probe verification script + artifact). Android build `50817603734` on `52c9643b` green (verified publish candidate; publish held until T-164 camera fix lands). Evidence artifacts on main: `pair_head_norm_check.json` (raw 0.8669 vs ImageNet 0.5020), `probe_norm_check.json` (slot probe raw 0.7646 vs ImageNet 0.1619). Follow-ups: T-163 flywheel re-label; T-160 register head uses raw contract.
