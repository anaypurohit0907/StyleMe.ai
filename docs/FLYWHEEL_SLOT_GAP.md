# Flywheel slot gap — T-161-fixed tagger vs GT on flat-lay vs worn crops

Analysis of the relabeled slices (2026-12-21, Yves). Source rows:
`ml/artifacts/flywheel_relabel_fpi_rows.jsonl` (39,494 flat-lays) and
`ml/artifacts/flywheel_relabel_slice1_rows.jsonl` (16,275 worn street crops);
GT slots from the flywheel manifests (`gt_slot`).

## Headline

| corpus | n | slot==GT (fixed tagger) |
|---|---|---|
| FPI flat-lays (in-distribution) | 39,494 | **95.5%** |
| Polyvore item images (e-commerce collages) | 20,000 (a+b slices) | **66.3%** |
| Fashionpedia train worn street crops | 16,275 | **32.4%** |

On worn crops the **zero-shot embedding beats the slot head**: zero-shot 58.9%,
slot probe 48.4%, MobileNet head **32.4%**. The head is trained on FPI
white-background flat-lays; worn crops (person + background) are out of
distribution.

## Worn-crop per-GT-slot recall (fixed tagger)

| GT slot | n | head recall | top confusions | probe recall |
|---|---|---|---|---|
| shoes | 4,793 | **3.9%** | accessory 3,534, bottom 865 | 27.1% |
| top | 2,280 | **19.2%** | outerwear 756, accessory 523 | 46.5% |
| dress | 1,455 | **15.5%** | bottom 402, outerwear 286 | 85.8% |
| bottom | 2,620 | 58.2% | accessory 823, outerwear 201 | 94.5% |
| accessory | 3,737 | 56.7% | bottom 902, outerwear 502 | 16.4% |
| outerwear | 1,390 | 56.1% | bottom 297, accessory 176 | 84.8% |

Polyvore per-slot recall: accessory 95.5%, bottom 55.5%, outerwear 48.1%,
shoes **41.5%** (→accessory 1,956), dress 39.7%, top **36.0%** (→accessory
1,047) — the head defaults to accessory on collage backgrounds.

Note: the slot head consumes raw pixels (no MobileCLIP), so the T-161 norm
fix did not change it — relabel slot flip rate on polyvore is only 2.5%
(249/10,000). The collapse is a pure domain gap, not a preprocessing bug.

Flat-lay (FPI) per-slot recall is 90.8–99.4% across all slots (weakest: top
90.8% → outerwear/dress).

## Confidence is not a safety net on worn crops

Head confidence on worn: correct mean 0.722, wrong mean 0.666 — and **1,919 of
11,001 wrong predictions have conf ≥ 0.9**. The app's 0.6 capture gate cannot
catch these. Subtype coverage: FPI 27.2%, worn 13.1%.

## Model-parity finding

The shipped app loads `slot_background_aug.onnx` (T-009: white 0.891 /
cluttered 0.925). The flywheel relabel pipeline (`segment_flywheel.py`) and
`ml/serve_tagger.py` load **`slot_product_mobilenet.onnx`** (the A/B baseline:
white 0.953 / cluttered **0.387**), and the T-163 relabel bundle carries only
the product head. So flywheel manifest `slot`/`slot_conf` values are NOT what
the shipped app predicts, and the product baseline is much weaker on cluttered
backgrounds (the app's real capture domain).

## Implications

1. **Worn sources**: `gt_slot` is the supervised label (100% coverage on
   fashionpedia-train). Tagger `slot` fields on worn crops are ~random — do not
   train or audit on them as if accurate; they are the disagreement queue.
2. **Retraining target (high value)**: 121,207 GT-labeled worn crops + 39,494
   FPI flat-lays + 40,000 Polyvore items now exist. Retraining the slot head
   with the T-009 background-aug recipe on worn + synthetic-bed/floor data
   directly attacks the 3.9% shoes / 19.2% top collapse (worn robustness) and
   keeps flat-lay accuracy.
3. **Label parity**: point `segment_flywheel.py` + `serve_tagger.py` at
   `slot_background_aug.onnx` (or export it into `ml/artifacts/`) so flywheel
   and dev-server labels match the shipped app.
   _(2026-12-23: superseded — both now label with the shipped `slot_worn_aug` head, T-203/T-205 parity.)_
4. **Capture gate**: on backgrounded crops, high head confidence is not
   trustworthy (1,919 wrong ≥0.9) — keep the coverage gate and GT/audit
   handling; do not tighten the conf gate as a fix.
5. **Caveat**: the app captures flat-lays on beds/floors, not worn street
   photos — the shipped background-aug head covers clutter (0.925); worn
   collapse matters for the street corpora and any worn-photo use.

## T-183 signal run (1-epoch CPU, 4,800 train crops: 3,600 worn + 1,200 FPI composited)

| metric | baseline head | zero-shot | **T-183 signal** |
|---|---|---|---|
| worn acc | 32.4% | 58.9% | **74.1%** |
| FPI acc | 95.5% | — | 76.5% (recipe bug — see below) |

Worn per-slot recall (signal): shoes **93.3%** (was 3.9%), dress 82.7% (15.5%),
outerwear 78.3% (56.1%), bottom 71.7% (58.2%), top 67.0% (19.2%), accessory
51.7% (56.7%).

FPI regression is a training-mix bug: the signal run composited 100% of FPI
crops onto synthetic surfaces, so plain white-bg flat-lays left the training
distribution. Fix: 50/50 plain + synthetic FPI mix (`train_slot_worn.py`).
Full T4 run (80k crops, 6 epochs, fixed mix) pending a free T4 slot.

## T-183 full run (T4, 4 epochs, 63,637 train crops: 9k/class worn + 2.5k/class FPI, 50/50 FPI plain+synthetic mix)

| metric | old head | zero-shot | signal (1-epoch) | **full run** |
|---|---|---|---|---|
| worn acc | 32.4% | 58.9% | 74.1% | **88.2%** |
| FPI acc | 95.5% | — | 76.5%→86.7% (fixed mix) | **97.9%** |

Worn per-slot recall (full): shoes **96.7%** (was 3.9%), bottom 92.2% (58.2%),
dress 90.9% (15.5%), accessory 84.3% (56.7%), outerwear 82.8% (56.1%), top
72.7% (19.2%). FPI per-slot recall: shoes 99.6%, bottom 98.9%, accessory 98.0%,
top 97.6%, dress 91.7%, outerwear 55.0% (small class n=276).

Model: `ml/artifacts/slot_worn_aug.onnx` (6.1MB — same MobileNetV3-Small size
as the shipped head; contract `pixels` [1,3,224,224] → `logits` [1,6] +
`slot_worn_aug.json` meta). Report: `ml/artifacts/slot_worn_report.json`.

Verdict: retraining on the flywheel's GT-labeled worn crops + 50/50 FPI mix
beats the shipped flat-lay head on **both** domains (worn +56pp, FPI +2.4pp)
at identical model size/latency. Shipping wiring (vision-v2 bundle +
onnx-tagger swap + capture-gate check) is the follow-up task.
