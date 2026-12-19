---
id: T-152
title: MobileCLIP fine-tune — unlock the encoder-bound dimensions (style register, sheen, improved fabric/pair heads)
status: in-progress
owner: Coco
reviewer: Onyx
priority: critical
depends_on: [T-104]
files: []
branch: Coco/T-152
updated_at: 2026-12-19T06:20Z
---

## Goal

Anay's order (2026-12-19): **"no need to freeze MobileCLIP — retrain it to make it better."** This un-locks the dimensions that failed on encoder limitations and upgrades everything built on the frozen embeddings.

## Why this is the big unlock

Every dimension that died in Phase A died for the same reason: frozen MobileCLIP-S1 embeddings don't carry the signal. Specifically:

- **Style register** (streetwear vs office vs evening): NO-GO at AUC 0.526 — the encoder literally can't see it
- **Sheen/luster**: NO-GO — no representation of specular highlights
- **Fabric/texture**: surviving at 0.679 via classical CV patches, but embeddings would lift it
- **Pattern**: dead as a discrete class — continuous scale (T-151) is the current rescue attempt, but a fashion-aware encoder might carry print signal

A fashion-tuned encoder changes the ceiling for ALL of these simultaneously.

## Approaches (in order of cost/effort — owner + lead pick)

### Option A: Supervised fine-tune of the image tower
- Standard transfer learning: unfreeze some/all of the FastViT-T8 image tower, train on the flywheel's 85k+ labeled crops (slot, subtype, fabric, + dimension labels as auxiliary heads)
- Cost: one Colab T4 session (~4–6h), or Kaggle
- Risk: catastrophic forgetting of general visual features (the text tower + prompts still need to match)
- Mitigation: LoRA on attention layers (rank 8–16) or freeze early blocks + fine-tune late blocks only

### Option B: LoRA adapters on the image tower
- Lowest-parameter change (rank 8–16 on attention projections), original weights intact
- Can be merged into the fp32 ONNX export for zero runtime change
- Best risk/benefit for the deployment constraint (same 89MB model)

### Option C: Distill from a larger CLIP
- Use a big CLIP (OpenCLIP ViT-L or Similarity/ViT-H) to embed the 85k crops, then train MobileCLIP-S1's image tower to match the big model's embeddings (feature distillation)
- This transfers "fashion awareness" without needing text labels for every image
- Cost: 2 Colab sessions (big model embedding pass + distill pass)

### Option D: Contrastive fine-tune with garment-text pairs
- Use Polyvore metadata descriptions + Fashionpedia attributes as text targets
- Contrastive loss (image-text alignment) — same training objective as original CLIP
- Highest quality but needs careful text curation

## Evaluation protocol (same as always)

- Signal re-test every dimension that failed Phase A (style register, sheen, pattern) on the fine-tuned embeddings
- All shipped heads re-evaluated: pair coherence (target >0.982), fabric (target >0.73), slot/subtype/color
- Oracle: both Anay verdict sets must hold (35/35 + 11/11)
- A/B ≥ 40%, uniqueness green
- ONNX parity check: fine-tuned encoder must export to fp32 ONNX with cosine > 0.999 vs PyTorch

## Deployment

- Same runtime (onnxruntime-react-native), same input size (256px), same 512-d output
- The ONNX file gets replaced in the vision bundle; probes/heads retrained on the new embeddings
- Test Lab capture rider exercises the full pipeline

## Guardrails

- The original frozen model stays in git as fallback; ship the fine-tuned one only if every gate passes
- Keep training data license-clean (non-commercial corpora for research use, same as always)
- If fine-tuning degrades general quality (color/formality probes regress), document and fall back to frozen
- [2026-12-19 06:35 UTC] approach: **Option B LoRA** (rank 8, alpha 16 on FastViT attention qkv/proj linears of `model.visual`; base weights frozen; auxiliary slot 6-way + register 7-way heads on the 512-d features; LoRA merged into base weights on GO → same fp32 ONNX export as notebook 01 cell 16). Data: HF `detection-datasets/fashionpedia` train stream (worn street, GT category names; capped 6k images / 26k crops) — slot labels from GT category map (T-104), outfit-level register labels from a GT-category-only adaptation of the T-113 `fpi_register_probe_prep` rule table. Gates: register mean OvR AUC ≥ 0.65 AND within-group lift > 0.03 AND Δ ≥ +0.05 over frozen baseline (T-113 battery, identical probe_battery); slot retention fine head ≥ frozen linear probe − 0.02. Script staged `ml/experiments/mobileclip_lora_finetune.py` (self-bootstrapping, session-death-safe EVAL_B64 + GitHub contents upload to `ml/artifacts/mobileclip_lora_eval.json`, crash handler). Launching remote T4 (`colab run --gpu T4 --keep --session coco-t152-mobileclip`).
