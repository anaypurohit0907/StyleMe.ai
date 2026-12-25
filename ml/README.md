# StyleMe ML pipeline

Six Colab notebooks (00–05). Run in order. Everything is idempotent and survives session death (`.done` markers + artifacts in `STYLEME_ROOT`).

| notebook | what it does | outputs |
|---|---|---|
| `00_setup_and_download.ipynb` | downloads verified eval data (DeepFashion2 val, Fashion Product small, Fashionpedia attributes, Polyvore annotations) | `raw/` |
| `01_taxonomy_and_zero_shot.ipynb` | encodes taxonomy prompts with MobileCLIP-S1, evaluates zero-shot, exports the image tower to ONNX, writes probe training data | `prompt_embeddings.npy`, `taxonomy.json`, `mobileclip_s1_image.onnx`, `probe_data.npz`, `eval_report.*` |
| `02_probe_finetune_and_export.ipynb` | fits linear probes for attributes that failed a gate, re-bundles (legacy v1 path — see Bundle as-built) | `probes.json`, legacy `styleme_vision_v1.zip` |
| `03_compatibility_abo.ipynb` | Polyvore fill-in-the-blank baseline (compatibility sanity check) | `compat_baseline.json` |
| `04_dataset_eval.ipynb` | benchmarks the shipped slot head at scale on public sets: DeepFashion2 val (anchor), Fashion Product (shoes/accessory), Fashionpedia street (worn realism), ModaNet (annotations only — no public bulk images) | `dataset_eval_report.md/json` |
| `05_segmentation_flywheel.ipynb` | offline auto-labeling flywheel (T-096): GT-mask cutouts, co-worn pairs, disagreement audit queue (see section below) | `flywheel/…` |

**User corrections flywheel (T-126):** `ml/scripts/export_corrections.py` turns production tag corrections into notebook 02's training rows — `python3 ml/scripts/export_corrections.py --input dump.sql` (from `wrangler d1 export`) or `--from-d1`, writing `ml/data/corrections.jsonl` (`{attr, value, embedding[512], at}`, no user ids). `--dry-run` prints per-attr counts + embedding coverage; nb02 cell 6 prints the file stats — the merge is manual by design so it cannot silently corrupt the probe.

## Verified data sources

| data | source | why |
|---|---|---|
| DeepFashion2 val (32k images + bbox/category CSV) | Kaggle `jami145/deepfashion2` | real slot labels |
| Fashion Product Images (small) | Kaggle `paramaggarwal/fashion-product-images-small` | `baseColour`, `usage`, `masterCategory` labels |
| Fashionpedia clean annotations | Kaggle `tpgd01/fashionpedia-filter-attributes` | textile-pattern + silhouette attributes |
| Fashionpedia val images | HF `sandrocaseiro/fashionpedia` | image bytes for the annotation split |
| Polyvore outfit annotations | Kaggle `nguynmcch/polyvore-outfits-data` | FITB benchmark |
| ModaNet annotations | GitHub `eBay/modanet` (git-lfs) | street-photo slot labels for T-009 augmentation; images not publicly scriptable — eval skipped, see notebook 04 |
| Fashionpedia images (HF) | HF `detection-datasets/fashionpedia` | street-photo slot benchmark split (worn garments) |

## Dataset slot benchmark (notebook 04 — T-023)

Scores the shipped slot head (zero-shot + `probes.json` probe) on public corpora against our
6-slot taxonomy. Gate: probe ≥ 0.90 on the DeepFashion2 anchor; street sets measure
worn-vs-flat distribution shift, not the gate. Sampling seed pinned (SEED=0) so numbers stay
comparable across T-009 retrains. All four corpora are non-commercial-licensed:
fine for eval/training research (T-009), re-review before commercial use. They supplement —
never replace — the 20–30 real labeled phone photos T-009 needs; no public set contains our
bed/floor phone flat-lays.

First Colab run (Yves, 2026-11-25, shipped probe):

| dataset | style | probe acc | n | notes |
|---|---|---|---|---|
| DeepFashion2 val | consumer photos (anchor) | **0.884** | 7,999 | below the 0.90 gate — no training change shipped on it, but the honest baseline for T-009 |
| Fashion Product Images | e-commerce flat-lays | **0.964** | 8,476 | strong on our capture style; **dress recall 0.68** is the weak class (shoes 1.00, accessory 0.99) |
| Fashionpedia (HF) | street (worn) | **0.534** | 3,853 | zero-shot 0.603; per-slot top 0.68, bottom 0.97, outerwear 0.82, shoes 0.40, accessory 0.27 — clear worn/OOD gap |
| ModaNet | street (worn) | skipped | — | repo clone yields git-lfs pointers, no bulk images — annotations remain T-009 augmentation labels |

Verdict (T-023/T-040): the shipped slot head holds flat-lay/e-commerce territory
(FPI 0.964) and sits just under the anchor gate on DF2 (0.884). The measured gaps are
**dress recall 0.68** on FPI and the street/worn collapse on Fashionpedia (0.534 vs 0.884);
both are concrete targets for T-009's background-augmented retrain. Full per-slot report:
[`docs/DATASET_EVAL.md`](../docs/DATASET_EVAL.md) (tracked; the raw JSON/caches stay in `ml/artifacts/`).

## Results (MobileCLIP-S1, 256px, 512-d)

| attribute | method | accuracy | gate |
|---|---|---|---|
| slot | zero-shot | 0.584 | 0.90 |
| slot | **linear probe** (DF2 + Fashion Product) | **0.930** | 0.90 ✅ |
| color | zero-shot | 0.596 | — |
| color | classical CV (studio product set) | 0.266 | 0.85 |
| color | classical CV (center median, solid palette) | **16/16 synthetic** | — |
| color | linear probe (diagnostic) | 0.642 | 0.85 |
| formality | zero-shot | 0.100 exact / 0.499 ±1 | 0.70 |
| formality | **linear probe** (3 coarse bands) | **0.942** | 0.70 ✅ |
| pattern | zero-shot / editable default | no signal found | 0.80 |
| fit | zero-shot / editable default | no signal found | 0.75 |
| ONNX vs PyTorch parity | 20 crops | cosine **1.000** | > 0.999 ✅ |

Pattern/fit probes were trained on Fashionpedia `train2020` (`ml/train_pattern_fit_probe.py`), but MobileCLIP-S1 embeddings carry no usable signal for these fine attributes: balanced accuracy was ~random (0.24/0.25) and the model predicted solid/regular for nearly everything. They are **not shipped**; the tag editor defaults to solid/regular and user corrections remain the flywheel. A fashion-specific encoder is the next lever.

### Runtime decision

- **TFLite was rejected.** `onnx2tf` produced a model with cosine **-0.12** vs PyTorch; int8 dynamic quantization scored **0.11**. FastViT is too sensitive for those paths without calibration.
- **Ship fp32 ONNX** (88.7 MB) with `onnxruntime-react-native`. Parity is exact. Static int8 with a calibration set is the later optimization.
- **Color uses classical CV, not a probe.** Center-crop median RGB → nearest palette anchor. Perfect on solid colors; robust on garment close-ups. The color probe stays in `probes.json` only as a diagnostic.
- The app applies probes as `argmax(W·e + b)` in TypeScript — no extra runtime.

## Bundle (as-built) — shipped vision v2

The app does **not** ship `styleme_vision_v1.zip`. `.github/workflows/android.yml`
downloads **`styleme_vision_v2.zip`** (101.7MB) from the **private `vision-v2`
GitHub release** in this repo via `gh release download vision-v2` and unzips it
into `apps/mobile/assets/vision` with `unzip -n` (no-clobber).

- **Composition (v2):** the untracked 88.7MB `mobileclip_s1_image.onnx` image
  tower + the tracked small heads/metadata: `prompt_embeddings.json` (not
  `.npy`), `taxonomy.json`, `probes.json` (slot/color/formality/fabric),
  `slot_worn_aug.onnx`/`.json` (T-183, shipped), `slot_product_mobilenet.onnx`/`.json`
  and `slot_background_aug.onnx`/`.json` (A/B baselines), `subtype_mobilenet.onnx`/`.json`
  (T-162 v2 15-class), `u2netp.onnx` (T-214/T-233 single-file street cutout).
- **Source of truth:** tracked repo files win — `unzip -n` never overwrites
  them (T-191); android.yml asserts `mobileclip_s1_image.onnx`,
  `slot_worn_aug.onnx`, `subtype_mobilenet.onnx`, `u2netp.onnx` exist and that
  every tracked `.onnx` is self-contained (T-232).
- **Refresh procedure:** when a tracked head changes, commit the asset under
  `apps/mobile/assets/vision/` (repo wins, no bundle change needed). Only when
  the untracked encoder `mobileclip_s1_image.onnx` changes must the
  `vision-v2` release asset `styleme_vision_v2.zip` be rebuilt/re-uploaded
  (private release because the repo + 88.7MB encoder are private; a clean
  checkout needs the bundle for a working ONNX tagger).
- Copy into the app build (see `apps/mobile/src/vision/README.md`).

### Legacy v1 bundle (`styleme_vision_v1.zip`, notebook 02 re-bundle)

```
prompt_embeddings.npy      # 44 x 512 prompt vectors
taxonomy.json              # prompt order + model metadata
mobileclip_s1_image.onnx   # image tower, fp32, input [1,3,256,256]
probes.json                # slot / color / formality linear heads
probe_data.npz             # training data for the next probe version
eval_report.md / .json
visual_grid_slots.png
```

This is the v1 legacy path only — not what `android.yml` ships.

## Colab CLI notes

- The CLI executes notebooks headless; `drive.mount` is skipped when `STYLEME_ROOT` is set.
- Set `KAGGLE_API_TOKEN` in the kernel (preamble) before running 00.
- Artifacts live in `/content/StyleMe` on the CLI runtime (ephemeral). Pull them out with `scp` through the CLI's SSH proxy before stopping the session.

## Subtype classifier (shipped)

Frozen MobileCLIP embeddings had no subtype signal (0.149 / 0.285). A small **MobileNetV3-Small** fine-tuned on Fashionpedia train2020 crops works:

| model | task | accuracy |
|---|---|---|
| MobileNetV3-Small v1 | 8 subtypes (shirt, t-shirt, sweater, tank, trousers, shorts, skirt, dress) | **0.690** |
| MobileNetV3-Small v2 (shipped, T-162) | 15-class head — blazer, blouse, boot, coat, dress, heel, jacket, jeans, sandal, shorts, skirt, sneaker, sweater, t-shirt, trousers | see `ml/experiments/subtype_v2_train.py` / T-162 log |

Shipped as `subtype_mobilenet.onnx` (6MB) with a confidence gate (0.6). The app's
picker list is generated from the same 15-label set (`MODEL_SUBTYPE_LABELS`,
T-222). Confident subtypes nudge formality (t-shirt/shorts → casual;
shirt/trousers → formal) and feed the engine's occasion rule. Training scripts:
`ml/experiments/train_subtype_mobilenet.py` (v1), `subtype_v2_train.py` (v2).

## Background-augmented slot head (T-009)

Same MobileNetV3-Small/FPI data, two recipes, 770-image holdout (seed 0):

| recipe | white bg | synthetic bed/floor |
|---|---|---|
| baseline (current) | **0.953** | 0.387 |
| background-augmented | 0.891 | **0.925** |

Compositing FPI cutouts onto procedural beds/floors buys **+53.8 pp** on cluttered
backgrounds for **−6.2 pp** on white. Exported as `slot_background_aug.onnx`
(now superseded on-device by the T-183 head below); `slot_product_mobilenet`
remains the A/B baseline. Train: `ml/experiments/train_slot_background_aug.py`.

## Worn-robust slot head (T-183, SHIPPED)

Trained on the flywheel's GT-labeled worn street crops + FPI (50/50
plain white + synthetic-surface composites), MobileNetV3-Small, same contract:

| metric | old head | zero-shot | **slot_worn_aug** |
|---|---|---|---|
| worn street acc | 32.4% | 58.9% | **88.2%** |
| FPI flat-lay acc | 95.5% | — | **97.9%** |

Worn per-slot recall: shoes 96.7% (was 3.9%), bottom 92.2%, dress 90.9%,
accessory 84.3%, outerwear 82.8%, top 72.7% (was 19.2%). 6.1MB,
`pixels` [1,3,224,224] → `logits` [1,6]. Shipped as `slot_worn_aug.onnx`
(tracked asset, T-203; `onnx-tagger.ts` loads it). Finding + full numbers:
`docs/FLYWHEEL_SLOT_GAP.md`. Train: `ml/experiments/train_slot_worn.py`
(4 epochs, 63,637 crops, 27 min T4; per-epoch GitHub checkpoints).

## Cutout model (u2netp, street-retrained T-214)

`u2netp.onnx` was fine-tuned on Fashionpedia val GT masks (1,158 street images,
8,776 polygons; held-out by image_id) — the same 320px contract
(`input.1` [1,3,320,320] ImageNet-norm, single sigmoid):

| eval set | old u2netp | **street-retrained** |
|---|---|---|
| raw backgrounded crops (n=144) | 0.463 mean IoU | **0.7074** (median 0.8169, ≥0.7: 28.5% → 68.1%) |
| clean GT-mask crops (n=225) | 0.951 | **0.9590** (≥0.7: 99.6%) |

**5.13MB single-file self-contained ONNX** (T-233 re-export: 249 initializers,
0 external; torch↔ONNX parity max 3.5e-5; standalone `onnx.load`/ORT verified).
The original 645KB export referenced an external `.onnx.data` sidecar that
`.gitignore` excluded → on-device ORT load failed and T-232 reverted to the
old 4.4MB model. `train_u2netp_worn.py` now internalizes external data after
torch export (`onnx.save_model(..., save_as_external_data=False)`), deletes the
sidecar, and asserts no `.onnx.data` reference + size >1MB. Train:
`ml/experiments/train_u2netp_worn.py`; eval: `ml/artifacts/u2netp_worn_eval.json`,
`docs/SEGMENTER_EVAL.md`.

## Segmentation data flywheel (T-096 — notebook 05)

Heavy offline auto-labeling over the staged corpora. Phase 1: Fashionpedia val
street photos — per-garment GT bbox + mask → white-composite cutout → labels
through the exact shipped pipeline (MobileCLIP + probes + slot/subtype heads +
dominant color) → confidence gate + disagreement audit queue.

Outputs (idempotent, resume-safe):
`flywheel/fashionpedia/{crops/*.png, manifest.jsonl, pairs.jsonl, audit.jsonl, summary.md}`.

- `pairs.jsonl` feeds the pair-priors / pair-coherence lanes (T-092/T-094/T-095).
- `manifest.jsonl` feeds head retraining (T-080) and real-crop oracle packs (batch-03+).
- `audit.jsonl` = head≠probe≠GT-category disagreements — agents sample-review,
  never auto-trust. Expected to be large on street photos (the 0.534 worn-gap is
  the thing being mined).
- Phase 2 (T-104/T-156): polyvore 40k + FPI 39,494 + fashionpedia-train 121,207
  → **206,633 combined crops / 65,831 pairs** in `ml/data/flywheel/combined/`
  (0 missing crop refs; crop paths are relative to each SOURCE dir; `gt_slot`
  is the supervised label on worn sources; phase-1 `source=="fashionpedia"`
  rows are 87% part-annotations — filter `gt_slot != null`).
- T-176 relabel: all 150,864 relabeled slices spliced under the T-161-fixed
  pipeline; T-183 worn slot retrain consumed the GT-labeled worn crops.
- Non-commercial license (eval/research), same as all four corpora.

Run: `ml/experiments/segment_flywheel.py --source fashionpedia [--limit N]` on
Colab (STYLEME_ROOT set). Checkpoints every 25 images; re-run resumes.
