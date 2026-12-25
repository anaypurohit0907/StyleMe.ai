# StyleMe data flywheel — datasets, labeling, retraining

> How data moves: public corpora → offline auto-labeling → audited crops → head retraining → shipped models → user corrections → next version. Canonical companion to [`VISION.md`](./VISION.md) (the models) and [`ENGINE.md`](./ENGINE.md) (the rules that consume the tags).

## The loop

```
public corpora (labeled eval + weakly-labeled bulk)
  → notebook 05 offline auto-labeling (segmented crops through the SHIPPED pipeline)
  → manifest.jsonl / pairs.jsonl / audit.jsonl        (ml/data/flywheel/combined/)
  → head retrains (worn slot, fabric, subtype, probes)  (ml/experiments/*)
  → shipped assets + engine weights (CI-gated)
  → app corrections (tag edits, exported via ml/scripts/export_corrections.py)
  → merged into probe training data (manual, by design)
  → next probe/head version → repeat
```

Every stage is idempotent and resumable — `.done` markers + artifacts under `STYLEME_ROOT`; checkpoints every 25 images in the segmentation pass.

## Dataset map

### Public corpora (notebook 00 downloads; all non-commercial — eval/research use only, re-review before any commercial use)

| data | source | role |
|---|---|---|
| DeepFashion2 val (32k images + bbox/category CSV) | Kaggle `jami145/deepfashion2` | slot-head **anchor** eval (gate: probe ≥0.90) |
| Fashion Product Images (small) | Kaggle `paramaggarwal/fashion-product-images-small` | e-commerce flat-lays; `baseColour`/`usage`/`masterCategory` labels; flat-lay training domain |
| Fashionpedia clean annotations + val images | Kaggle `tpgd01/fashionpedia-filter-attributes` + HF `sandrocaseiro/fashionpedia` | textile-pattern/silhouette attributes; **street/worn** realism + GT masks |
| Fashionpedia images (HF `detection-datasets/fashionpedia`) | HF | street-photo slot benchmark split |
| Polyvore outfit annotations | Kaggle `nguynmcch/polyvore-outfits-data` | fill-in-the-blank compatibility baseline (notebook 03) + bulk item images |
| ModaNet annotations | GitHub `eBay/modanet` (git-lfs) | street slot labels for augmentation only — no public bulk images, eval skipped |

### The flywheel corpus (notebook 05 / T-096 → T-104/T-156/T-176)

- **Phase 1** — Fashionpedia val street photos: per-garment GT bbox + mask → white-composite cutout → labels through the exact shipped pipeline (MobileCLIP + probes + slot/subtype heads + dominant color) → confidence gate + audit queue. Outputs: `flywheel/fashionpedia/{crops/*.png, manifest.jsonl, pairs.jsonl, audit.jsonl, summary.md}`.
- **Phase 2** — Polyvore 40k + FPI 39,494 + Fashionpedia-train 121,207 → **206,633 combined crops / 65,831 pairs** in `ml/data/flywheel/combined/` (0 missing crop refs; crop paths relative to each SOURCE dir; phase-1 `source=="fashionpedia"` rows are 87% part-annotations — filter `gt_slot != null`).
- **T-176 relabel:** all 150,864 relabeled slices re-spliced under the T-161-fixed (raw-0..1) pipeline; the T-183 worn-slot retrain consumed the GT-labeled worn crops from this corpus.
- `pairs.jsonl` feeds the pair-priors / pair-coherence lanes (T-092/T-094/T-095 → T-141 head); `manifest.jsonl` feeds head retrains and real-crop oracle packs (batch-03+).
- `audit.jsonl` = head≠probe≠GT-category disagreements — **agents sample-review, never auto-trust**. Expected to be large on street photos; the worn gap (probe 0.534 on Fashionpedia) is precisely what the corpus is mined to fix.
- Run: `ml/experiments/segment_flywheel.py --source fashionpedia [--limit N]` on Colab (`STYLEME_ROOT` set).

### GitHub release backups: `flywheel-corpus-1` + `flywheel-corpus-2` — complete corpus coverage

The two releases together back up the full 3.5 GB local corpus (T-374, verified 2026-12-25):

| release | covers | size | sha256 |
|---|---|---|---|
| `flywheel-corpus-1` (2026-12-18, T-141) | fashionpedia-train crops (2.0 GB) + polyvore crops (543 MB) + `pairs_all.jsonl` + fabric/sheen labels | 734,231,856 B | `cf5eeeb6…` (API-verified) |
| `flywheel-corpus-2` (T-374) | `combined/` (manifest_all, pairs_all, audit_all, summary) + `fashionpedia/` phase-1 crops + `fpi/` flywheel-labeled crops + `fw_1730/fw_1900/fw_meta` snapshot archives | 595,558,044 B | `68bb1181…` (tar listing verified: 45,445 entries) |

Restore: download both, extract corpus-1 then corpus-2 into `ml/data/flywheel/` (crop paths are relative to each SOURCE dir). The `vision-v2` release (encoder bundle) is verified separately: `styleme_vision_v2.zip` 101,758,259 B, sha256 `f8450dda…`.

## Labeling pipeline (what a crop actually goes through)

1. GT bbox + mask (where the source has one) → u2netp cutout → white-composite.
2. The **shipped** tagger, unchanged: MobileCLIP embedding (raw 0..1) → probes → slot/subtype heads → classical dominant color.
3. Confidence gates + cross-head disagreement rules decide {auto-label, audit}.
4. `manifest.jsonl` row: crop path, source, `gt_slot` (supervised label on worn sources), predicted attrs, confidence.
5. `pairs.jsonl`: co-outfit item pairs with both embeddings — the compatibility training signal.

The invariant that makes the flywheel trustworthy: **labels are produced by the same pipeline that ships**, so retraining data and production behavior can't drift apart silently — and the audit queue catches the disagreements that would.

## Training notebooks (Colab, run in order)

| notebook | job | outputs |
|---|---|---|
| `00_setup_and_download.ipynb` | verified downloads of the corpora above | `raw/` |
| `01_taxonomy_and_zero_shot.ipynb` | taxonomy prompts → MobileCLIP; zero-shot eval; ONNX export; probe training data | `prompt_embeddings.npy`, `taxonomy.json`, `mobileclip_s1_image.onnx`, `probe_data.npz`, `eval_report.*` |
| `02_probe_finetune_and_export.ipynb` | linear probes for gate-failing attrs; corrections merge (cell 6, manual) | `probes.json` (legacy v1 bundle path) |
| `03_compatibility_abo.ipynb` | Polyvore fill-in-the-blank compatibility baseline | `compat_baseline.json` |
| `04_dataset_eval.ipynb` | slot-head benchmark on public corpora (SEED=0 pinned) | `dataset_eval_report.{md,json}` → [`DATASET_EVAL.md`](./DATASET_EVAL.md) |
| `05_segmentation_flywheel.ipynb` | offline auto-labeling flywheel (phases above) | `flywheel/…` |

Colab CLI notes: headless execution; `drive.mount` skipped when `STYLEME_ROOT` is set; `KAGGLE_API_TOKEN` in the kernel preamble; artifacts live in `/content/StyleMe` (ephemeral) — `scp` them out through the CLI SSH proxy before stopping the session.

## How retraining happens (which head ← which data)

| head | training data | script | shipped result |
|---|---|---|---|
| slot probes | DF2 + FPI flat-lays + corrections | notebook 02 | slot 0.930 / formality 0.942 |
| slot worn head | flywheel GT-labeled worn crops + FPI composites (63,637 crops) | `train_slot_worn.py` | worn street 32.4% → **88.2%** (T-183) |
| slot background-aug | FPI cutouts on procedural beds/floors (770-image holdout, seed 0) | `train_slot_background_aug.py` | cluttered-bg 0.387 → 0.925 (T-009; superseded on-device by T-183, kept as A/B baseline) |
| subtype v2 | Fashionpedia train crops + keyword-joined labels (n_train 53,635) | `subtype_v2_train.py` | macro 0.690 → **0.7980** (T-162) |
| u2netp | Fashionpedia val GT masks (1,158 images / 8,776 polygons) | `train_u2netp_worn.py` | mean IoU 0.463 → **0.7074** (T-214/T-233) |
| fabric GLCM union | flat-lay corpus + segmented crops union | `train_fabric_segmented_export.py` | seg-domain AUC +0.038 at full 9-class coverage (T-147) |
| pair coherence | T-104 flywheel pairs + DF2 (v5 union) | `train_pair_coherence_flywheel.py` | street-val AUC 0.7489 → **0.8825** (T-141) |
| register head | flywheel outfit embeddings (T-113 battery) | `train_register_head.py` + `export_register_head_ts.py` | battery mean AUC **0.8825** (T-160) |

Every retrain re-exports to the repo's tracked asset or engine weight file, rides a PR with CI + arm64 + the oracle sets, and regenerates packs to prove the deployment domain moved — the wave-06/09/10/11/12 arcs are the worked examples.

## How new data flows in

- **User corrections (production):** `ml/scripts/export_corrections.py --from-d1` (from `wrangler d1 export`) writes `ml/data/corrections.jsonl` — `{attr, value, embedding[512], at}`, no user ids. `--dry-run` prints per-attr counts + embedding coverage. Notebook 02 cell 6 prints file stats; **the merge into probe training data is manual by design** so it cannot silently corrupt a probe.
- **Backfill:** the T-175 chain (retagAll embedding fix → backfill core → app-start hook → stale-snapshot guards → item-sheet button) keeps existing wardrobes on the current pipeline after tagger changes.
- **Real phone photos:** the public corpora supplement — never replace — the 20–30 real labeled phone flat-lays (bed/floor capture style) that no public set contains (T-009's bar).
- **Retire/regen discipline:** when a tracked head changes, commit the asset (repo wins over the release bundle); only an encoder change requires rebuilding the `vision-v2` release zip.

## Honest negatives (recorded, not zombie)

- **Sheen** (T-149): studio-flash product photography blows out highlights on every fabric — sub-chance across 3 configs. Data kept in `polyvore_sheen_labels.json`.
- **Pattern/fit probes**: no usable MobileCLIP-S1 signal (~random balanced accuracy) — not shipped; corrections are the path.
- **Item-id collaborative filtering** (notebook 03): does not transfer — the disjoint split guarantees the completing item never co-occurs with the partial outfit in training, and the baseline shows why pair signals must come from real co-outfit pairs, not co-occurrence counts.
- **TFLite/onnx2tf and int8-dynamic** quantization: parity collapse (−0.12/0.11) — fp32 ONNX is the contract.

Traceability: crop/pair counts and pipeline invariants from `ml/README.md` and notebook 05; relabel slice stats in `ml/artifacts/flywheel_relabel_*.json`; release assets verified against the `flywheel-corpus-1` GitHub release.
