---
id: T-152
title: MobileCLIP fine-tune — unlock the encoder-bound dimensions (style register, sheen, improved fabric/pair heads)
status: done
owner: Coco
reviewer: Onyx
priority: critical
depends_on: [T-104]
files: []
branch: Coco/T-152
updated_at: 2026-12-21T16:45Z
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
- [2026-12-19 07:05 UTC] **runs + results (Colab T4, remote only; session stopped):**
  - **v1** (HF fashionpedia stream 2,099 outfits / 7,887 crops; GT-category-only register rules): confounded labels (frozen baseline 0.88 overall, skewed 50/50 split, no tagger fields) + slot head unconverged (0.50 vs 0.866 frozen probe) → NO-GO; artifact `ml/artifacts/mobileclip_lora_eval.json`. Lesson: not an encoder verdict (Rei's post-mortem agrees) — wrong labels + 122 steps.
  - **v2** (T-113 labeled pack, 3,650 outfits / 16,275 crops, md5 15% val = 516 outfits; LoRA rank 8 on 8 attention linears + register head + cosine self-distillation w=0.5; 2 epochs; 14,024 train crops; memory-light path pipeline): register fine **0.8842** vs baseline **0.8493** (Δ **+0.035**, 6/7 classes up), within-group lift unmeasurable (0 groups ≥20 on 516 val), retention cosine **0.5014** (gate ≥0.85 fail) → NO-GO.
  - **v3** (distillation w=2.0, 4 epochs, LoRA lr 1e-4, within-group groups ≥5): register fine **0.8755** vs baseline **0.8493** (Δ **+0.026** < +0.05), **within-group lift 0.206** (>0.03 ✓ — real signal beyond composition), retention **0.6758** (fail ≥0.85) → NO-GO. Artifact `ml/artifacts/mobileclip_lora_eval_t113.json` (v3, uploaded).
  - **Read:** LoRA adaptation on this pack moves register in the right direction (within-group lift +0.21 at w=2.0; 6/7 classes up at w=0.5) but cannot satisfy both Δ≥+0.05 and retention ≥0.85 at once — stronger distillation protects retention (0.50→0.68) while shrinking the gain (+0.035→+0.026). Baseline on the 516-outfit val subset is already 0.849 (vs T-113 full-pack 0.6051 on 5-fold all-outfit battery — subset/split comparability caveat). Script `ml/experiments/mobileclip_lora_finetune.py` (self-bootstrapping, memory-light, progress-log, EVAL_B64 + contents-API upload). **Next options for lead/Anay:** (a) Option C — distill the image tower from a larger CLIP (OpenCLIP ViT-L) on the 105k flywheel crops (no label dependence, bigger ceiling); (b) relax retention gate / target only last stage LoRA with lower rank; (c) more epochs + larger label pack (T-156 wave 2). No weights merged; no ONNX shipped.
- [2026-12-19 09:10 UTC] **Option C (ViT-L/14 distillation) run**: `ml/experiments/mobileclip_distill.py` (LoRA rank 8 + 512→768 proj head, cosine to OpenCLIP ViT-L/14 + register CE 0.5, 2 epochs, 610s T4) → register fine 0.8747 vs baseline 0.8493 (Δ +0.0254), within-group lift **0.2154** ✓, teacher alignment **0.9078** ✓ (distillation landed) → NO-GO on the Δ≥+0.05 gate. Artifact `ml/artifacts/mobileclip_distill_eval.json`. Both LoRA approaches plateau ≈ +0.03 on the 516-outfit val subset.
- [2026-12-19 09:10 UTC] **BIG DIAGNOSTIC FINDING (under verification):** full-pack frozen register battery (3,650 outfits, T-113's exact labels + probe_battery, open_clip MobileCLIP-S1 torch path) = **mean AUC 0.8808 / within-group lift 0.2168** — vs T-113's reported **0.6051 / 0.002**. Per-class open_clip: evening 0.831, heritage 0.878, minimal 0.900, street 0.877, workwear 0.919. If confirmed, the T-113 register NO-GO ("frozen encoder can't see register") was a **pipeline artifact**, not an encoder limit — register is readable from frozen MobileCLIP-S1 at ~0.88. Checking ONNX-shipped-encoder vs torch parity + ONNX battery now (script `/tmp/opencode/check_onnx_register.py`, artifact will land as `ml/artifacts/register_baseline_check.json`). This also explains why LoRA Δ was small: the val-subset baseline was already 0.849.
- [2026-12-21 14:00 UTC] **root cause of the diagnostic discrepancy (Rei, T-160):** ONNX preprocessing norm mismatch — open_clip `preprocess` uses CLIP mean/std; T-113 probe + serve_tagger + flywheel + mobile use ImageNet mean/std. My 0.8808 open_clip battery is the correctly-normalized result; the encoder was never register-bound. LoRA Δ gates were measured against an already-high baseline; per Onyx ruling the bounded retry is superseded — recommend closing T-152 as documented negative (no weights shipped, scripts + artifacts kept) and parking encoder retrain. Follow-up for the downstream consequences: T-161 (probes + pair-head trained on CLIP-norm embeddings vs mobile ImageNet-norm inference).

- [2026-12-21 16:45 UTC] **CLOSED as documented negative (owner + Rei disposition; no weights shipped).** T-160/T-161 settled the root cause: frozen MobileCLIP-S1 register is 0.8817 AUC / 0.2167 lift with the correct raw-0..1 contract (T-113 0.6051 was an ImageNet-norm artifact). LoRA v1/v2/v3 + Option C ViT-L distill are documented NO-GOs vs the frozen baseline; scripts (`ml/experiments/mobileclip_lora_finetune.py`, `mobileclip_distill.py`) and eval artifacts kept for the record. Encoder retrain parked; no ONNX/weights merged.
