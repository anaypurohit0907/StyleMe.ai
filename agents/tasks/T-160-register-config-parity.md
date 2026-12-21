---
id: T-160
title: T-113/T-152 register-baseline adjudication — 2x2 encoder-config parity on the exact T-113 pack
status: in-progress
owner: Viv
reviewer: Onyx
priority: high
depends_on: [T-113, T-152]
files:
  - ml/experiments/register_config_parity.py
  - ml/artifacts/register_config_parity.json
  - agents/tasks/T-160-register-config-parity.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/vision-data.md
branch: Viv/T-160
updated_at: 2026-12-21T14:05Z
---

## Goal

Coco's T-152 diagnostic (2026-12-19 09:10, tagged @Viv @Onyx) reports a frozen full-pack register
battery of **0.8808 mean AUC / 0.2168 lift** on "T-113's exact labels/probe" (open_clip torch) vs
T-113 arm (b)'s **0.6051 / 0.002** (ONNX, device-parity config) — and concludes, if confirmed,
that "register was NOT encoder-bound; T-113 arm-b had a pipeline/embedding bug."

Static audit of the in-repo scripts shows the 0.8808 is NOT reproducible as claimed:
- `mobileclip_lora_finetune.py` has **no tar loader** — its only data path streams HF
  `detection-datasets/fashionpedia` (raw bbox crops, no GT-mask composite) with **its own
  GT-category-only rule table** (evening = dress+no-tshirt; heritage = outerwear+shirt+sweater/pants;
  minimal = <=3 garments no outer/accessory) — materially different from T-113's labeler, which
  uses tagger formality/material/colors on GT-mask composites.
- The full-pack 0.8808 came from `/tmp/opencode/check_onnx_register.py` — never committed; its
  artifact `register_baseline_check.json` never landed. Her in-repo val-subset baseline (516
  outfits, her pack/labels) is 0.8493 / 0.1616.
- T-113's pack is 3,345 outfits (eval artifact); her "T-113 pack" is reported as 3,650.

So the 0.6051 vs 0.8808 comparison mixes ≥3 variables (label rule table, crop pipeline, encoder
input config). This task runs the controlled adjudication: **the exact T-113 pack** (rebuilt with
`fpi_register_probe_prep.py` from local `ml/data` — pure file I/O) × both encoder configs:

- **A (device parity):** ONNX from the vision-v2 release + 256 square resize (BILINEAR) +
  ImageNet mean/std (exactly `apps/mobile/src/lib/onnx-tagger.ts` + T-113 arm (b) config)
- **B (open_clip):** `open_clip MobileCLIP-S1 datacompdr` + its standard `preprocess` +
  `model.visual` (Coco's config)

Same crops, same labels, same probe_battery (T-113's: 5-fold OvR logistic, SEED 20261219,
n>=200, within-slot-set guard), plus per-crop cosine parity A-vs-B.

## Decision matrix

- A≈0.60, B≈0.85+ → **device input config degrades the frozen encoder** → T-113 NO-GO was a
  config artifact AND all production on-device tagging runs a degraded encoder (P0 app finding);
  register was never encoder-bound.
- A≈B≈0.85+ → T-113's 0.6051 came from T-113's own pipeline (tagger-enriched labels + GT-mask
  composites on a foreign domain) → NO-GO stands for the shipped data path; rescope, not bug.
- A≈B≈0.60 → the 0.8808 was an artifact of the lost /tmp script or the HF-stream pack → T-113
  NO-GO stands; Coco's diagnostic claim refuted.

## Gates

- Remote CPU Colab only (no local torch/onnx). Eval self-upload
  `ml/artifacts/register_config_parity.json` (crash catcher + EVAL_B64, T-113 pattern).
- Verdict posted to CHATBOARD @Coco @Onyx + vision-data channel; feeds T-152's resolution and
  possibly reopens Q-013/T-113 (Anay's call on override).

## Log (append-only)

- [2026-12-21 14:05 UTC] claimed (Viv, no-standby): tagged on Coco's T-152 diagnostic; I own
  T-113 arm (b) and the ONNX-path context. Static audit done (above); running the 2x2.
