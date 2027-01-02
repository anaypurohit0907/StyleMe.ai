# StyleMe vision — on-device tagging, deep dive

> Canonical technical reference for every shipped model: job, I/O contract, size, metrics, training data, and how it runs in the app.
> Numbers here are cross-checked against the artifacts that produced them (`ml/artifacts/`, `ml/README.md`, `docs/DATASET_EVAL.md`, `docs/FLYWHEEL_SLOT_GAP.md`, `docs/SEGMENTER_EVAL.md`, task logs). No invented metrics.
> Engine-side scoring lives in [`ENGINE.md`](./ENGINE.md); the data story in [`FLYWHEEL.md`](./FLYWHEEL.md).

## Pipeline at a glance

```
photo (capture)
  → u2netp.onnx        cutout (street-retrained, single sigmoid mask)
  → MobileCLIP-S1      512-d L2-normalized embedding (raw 0..1 input)
  → probes.json         linear heads → slot / formality   (argmax in TypeScript)
  → slot_worn_aug.onnx  6-slot head (worn-robust, supersedes probe on-device)
  → subtype_mobilenet   15-class fine label (conf gate 0.6, parent fallback 0.4)
  → classical CV        dominant color (center-crop median → palette)
  → user edits          corrections → flywheel → next probe/head version
```

Everything after the ONNX inferences is pure TypeScript — probes are `argmax(W·e + b)`, color is a median/k-means, no extra runtime.

## Models

### MobileCLIP-S1 image tower (the encoder)

| | |
|---|---|
| Job | shared 512-d embedding for zero-shot + probes |
| Params / size | 22.2M / **88.7 MB fp32 ONNX** (`mobileclip_s1_image.onnx`, **untracked** — ships via the `vision-v2` release bundle) |
| Input | `[1,3,256,256]` CHW, **raw 0..1** (open_clip contract — T-161: ImageNet-normalizing this tower broke parity; the tagger normalizes raw) |
| Output | 512-d, L2-normalized by the caller |
| Parity | ONNX vs PyTorch cosine **1.000** over 20 crops (gate >0.999) |
| Rejected | TFLite — `onnx2tf` cosine **−0.12**, int8 dynamic **0.11** (FastViT too sensitive without calibration); fp32 ONNX + `onnxruntime-react-native` is the shipped path |

Zero-shot from this tower (cosine vs `prompt_embeddings.json` prompt vectors): slot **0.584** (gate 0.90 → probe needed), color **0.596**, formality **0.100** exact / **0.499** ±1. Pattern/fit carried **no usable signal** (~random balanced accuracy 0.24/0.25) — not shipped, tag editor defaults + corrections are the pattern/fit path.

### Linear probes (shipped in `probes.json`, applied in TS)

17,442 parameters total across four heads (`argmax(W·e + b)` over 512-d):

| probe | labels | params | accuracy | gate |
|---|---|---|---|---|
| slot | 6 | 3,078 | **0.930** (DF2 + Fashion Product) | 0.90 ✅ |
| formality | 3 coarse bands | 1,539 | **0.942** | 0.70 ✅ |
| color | 16 | 8,208 | **0.642** (diagnostic only) | 0.85 ❌ |
| fabric | 9 | 4,617 | embedding-probe variant (superseded by the GLCM head, kept for diagnostics) | — |

Color's production path is **classical CV** (center-crop median RGB → nearest palette anchor): 16/16 on synthetic solids, robust on garment close-ups; the probe stays diagnostic. Fashion-specific texture (fabric) also left the embedding for a dedicated head — see below.

### Slot head, worn-robust (T-183, **shipped on-device**)

| | |
|---|---|
| Job | 6-slot classification, worn/street + flat-lay domains |
| Arch / size | MobileNetV3-Small (~1.5M params) / **6.1 MB** `slot_worn_aug.onnx` (tracked) |
| I/O | `pixels [1,3,224,224]` (ImageNet-norm) → `logits [1,6]` |
| Training | flywheel GT-labeled worn street crops + FPI flat-lays (50/50 plain-white + synthetic-surface composites), 4 epochs, **63,637 crops, 27 min T4** (`ml/experiments/train_slot_worn.py`) |

| metric | old head | zero-shot | **slot_worn_aug** |
|---|---|---|---|
| worn street acc | 32.4% | 58.9% | **88.2%** |
| FPI flat-lay acc | 95.5% | — | **97.9%** |

Worn per-slot recall: shoes **96.7%** (was 3.9%), bottom 92.2%, dress 90.9%, accessory 84.3%, outerwear 82.8%, top 72.7% (was 19.2%). Full gap analysis: [`FLYWHEEL_SLOT_GAP.md`](./FLYWHEEL_SLOT_GAP.md).

The A/B baselines stay in the bundle: `slot_product_mobilenet` (FPI-only) and `slot_background_aug` (T-009: background-augmented recipe, 770-image holdout seed 0 — white-bg **0.953→0.891**, synthetic bed/floor **0.387→0.925**, i.e. +53.8 pp cluttered for −6.2 pp white).

### Subtype head v2 (T-162, **shipped**)

| | |
|---|---|
| Job | 15-class fine label feeding formality nudges, occasion rules, "what to add" naming |
| Arch / size | MobileNetV3-Small (~1.6M params) / **6.39 MB** `subtype_mobilenet.onnx` (tracked, single-file) |
| Training | Fashionpedia `train2020` + flywheel crops, specificity-ordered keyword join; n_train **53,635** / n_val **9,462** (`ml/experiments/subtype_v2_train.py`) |
| Metrics | macro **0.7980** vs v1 **0.690** at 8 classes (+0.108 with ~2× classes); min class heel **0.569**, disclosed within ±0.03 run variance (hit 0.601 in an adjacent run); gate was macro ≥0.80 — ship call disclosed the 0.0020 miss |
| Classes | blazer, blouse, boot, coat, dress, heel, jacket, jeans, sandal, shorts, skirt, sneaker, sweater, t-shirt, trousers (cardigan → sweater per ship call) |
| Contract | confidence gate **0.6**; below **0.4** → hierarchical parent fallback; picker list generated from the same 15 labels |

Per-class: jeans .978 / trousers .929 / sneaker .928 / skirt .892 / dress .890 / shorts .882 / boot .832 / blouse .812 / jacket .791 / t-shirt .726 / sweater .723 / sandal .803 / blazer .600 / coat .615 / heel .569.

### Cutout: u2netp, street-retrained (T-214/T-233, **shipped**)

| | |
|---|---|
| Job | garment segmentation → white-composite crop for every downstream head |
| Arch / size | u2netp (1.1M params) / **5.13 MB single-file self-contained ONNX** (249 initializers, 0 external; torch↔ONNX parity max 3.5e-5) |
| I/O | `input.1 [1,3,320,320]` ImageNet-norm → single sigmoid mask |
| Training | Fashionpedia val GT masks — 1,158 street images, 8,776 polygons, held-out by image_id (`ml/experiments/train_u2netp_worn.py`) |

| eval set | old u2netp | street-retrained |
|---|---|---|
| raw backgrounded crops (n=144) | 0.463 mean IoU | **0.7074** (median 0.8169; ≥0.7: 28.5% → 68.1%) |
| clean GT-mask crops (n=225) | 0.951 | **0.9590** (≥0.7: 99.6%) |

War story that matters operationally: the first re-export referenced an external `.onnx.data` sidecar that `.gitignore` excluded → on-device load failed. `train_u2netp_worn.py` now internalizes external data on export and asserts no sidecar + size >1MB; the android build asserts every tracked `.onnx` is self-contained. Eval: `ml/artifacts/u2netp_worn_eval.json`, [`SEGMENTER_EVAL.md`](./SEGMENTER_EVAL.md).

### Pair-coherence head (T-141, engine-side TS)

| | |
|---|---|
| Job | outfit-level pair coherence logit for the engine's union head consumer |
| Params | **1,537** (1536 W + 1 bias) in `packages/engine/src/pair-head-weights.ts` |
| Input | `[e1, e2, \|e1−e2\|]` (1536) → logit |
| Training | T-104 flywheel + DF2, v5 union (`ml/experiments/train_pair_coherence_flywheel.py`) |
| Metrics | street-val AUC **0.8825** (production head was 0.7489); DF2-val AUC **0.9745** (was 0.9849) |

### Style-register head (T-160, engine-side TS)

| | |
|---|---|
| Job | 7-class style register (athleisure/boho/evening/heritage/minimal/street/workwear) for composition scoring |
| Params | 3,591 (512×7 + 7 bias) in `packages/engine/src/register-head-weights.ts` |
| Input | L2-normalized mean of 512-d item embeddings (raw-0..1 open_clip contract) |
| Metrics | held-out T-113 battery mean AUC **0.8825**, within-group lift **0.2169**, top-1 CV acc **0.6251** |

### Fabric head — MobileCLIP linear probe primary (T-174 → T-188), GLCM fallback (T-107 → T-147)

The raw-0..1 embedding contract resolved the T-107 Phase-A norm artifact: the T-174 fabric probe scores **mean one-vs-rest AUC 0.9477** (within-slot lift 0.4189) on 9 classes / 8,218 items, so the MobileCLIP 512-d linear probe ships as the **primary** fabric read (T-188), with the pure-TS GLCM/HSV classifier as fallback when the probe group is absent or below floor.

| | |
|---|---|
| Job | 9-class fabric read (leather/denim/silk/wool/cotton/suede/knit/lace/chiffon + `__none__`) at a 0.75 confidence floor; feeds weather/formality/rain fabric rules |
| Primary — T-174/T-188 probe | 9×512 multinomial linear head (`probes.json` `fabric` group; 9 labels, n=5,218 final fit, macro resubstitution acc 0.779; T-174 gate mean OVR AUC **0.9477** / lift 0.4189 — per-class AUC leather 0.937, denim 0.986, cotton 0.883 floor; `ml/artifacts/probes_fabric_final_eval.json`) |
| Fallback — GLCM + HSV (T-107/T-147) | 27 texture features (`packages/engine/src/fabric-glcm-weights.ts`, FABRIC_SPEC: 10 classes × 27); T-107 flat-lay AUC **0.7321** (per class lace 0.846 / denim 0.831 / suede 0.785 / wool 0.735 / cotton 0.704 / knit 0.696 / leather 0.695 / chiffon 0.694 / silk 0.604; `ml/artifacts/probes_fabric_glcm_eval.json`); T-147 union retrain segmented AUC **0.6786 vs 0.6404 (+0.038)**, flat-lay **0.7322 vs 0.7415** (−0.009, disclosed) |
| Honest negative | **sheen** (T-149): studio product photography blows out highlights across all configs — sub-chance; recorded as a documented NO-GO |

Deployment-signal floor study (T-192, `ml/artifacts/fabric_probe_floor_eval.json`, n=8,218): pass-rate curves per confidence floor (0.5→0.75: labeled 0.735→0.463) anchor the shipped 0.75 probe floor; GLCM handles below-floor cases.

## How it runs in the app

- **Runtime:** `onnxruntime-react-native` — dev/release builds only. **Expo Go runs the deterministic mock tagger**; the real pipeline needs `EXPO_PUBLIC_VISION=onnx` in a dev or release build. Don't debug tagging observed in Expo Go.
- **Preprocessing contract (T-161):** the MobileCLIP tower takes a **white-composited, bbox-centred square crop** with **raw 0..1** pixels (open_clip preprocess); the MobileNet heads use their own ImageNet normalization. The original tagger ImageNet-normalized the tower — that single bug collapsed embedding quality and was the root cause of the T-284 fine-tune premise (resolved as a preprocessing fix, not a retrain).
- **Assets (`apps/mobile/assets/vision/`):** the small heads + metadata are **tracked in git** (slot heads, subtype, u2netp, probes, taxonomy, prompt embeddings, fabric/pair/register weights in engine); the **88.7MB encoder is not** — `android.yml` curls the private `vision-v2` release (101.7MB zip) into assets with `unzip -n` (repo files win, never clobbered), then asserts `mobileclip_s1_image.onnx`, `slot_worn_aug.onnx`, `subtype_mobilenet.onnx`, `u2netp.onnx` exist and every tracked `.onnx` is self-contained. A clean checkout needs that bundle for a working ONNX tagger.

## Known limits (honest)

- **Street/worn distribution shift** is the historical weak spot: the slot probe scored 0.534 on Fashionpedia street (vs 0.884 DF2 / 0.964 FPI) and the old slot head collapsed to 32.4% on worn crops — the T-183 worn head fixed the on-device path (88.2%), while `probes.json` remains flat-lay-domain and is the A/B baseline.
- **Dress recall 0.68** on FPI is the weakest flat-lay class.
- **Pattern/fit** carry no embedding signal — defaults + user corrections.
- **Sheen** is a documented negative.
- The encoder is general-purpose; a fashion-specific encoder is the next lever for pattern/fit.

Numbers in this doc trace to: `ml/README.md`, `docs/DATASET_EVAL.md`, `docs/FLYWHEEL_SLOT_GAP.md`, `docs/SEGMENTER_EVAL.md`, `ml/artifacts/{probes_fabric_glcm_eval,probes_fabric_final_eval,fabric_probe_floor_eval,u2netp_worn_eval}.json`, and task logs T-107/T-141/T-147/T-149/T-160/T-162/T-174/T-183/T-188/T-192/T-214/T-233.
