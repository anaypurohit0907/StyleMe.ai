---
id: T-096
title: Segmentation data flywheel — heavy offline segmenters auto-label the image corpora for tuning
status: done
owner: Onyx
reviewer: Onyx
priority: high
depends_on: []
files:
  - ml/experiments/segment_flywheel.py
  - ml/05_segmentation_flywheel.ipynb
  - ml/README.md
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-096-segmentation-data-flywheel.md
branch: Yves/T-096
updated_at: 2026-12-17T15:45Z
---

## Goal

Anay's order (2026-12-17 12:05 UTC): "try segmentation models so we can get way more data for tuning" + the standing creative mandate. Key insight: the shipped app needs a phone-sized cutout model, but the **labeling pipeline does not** — Colab T4 can run heavy segmentation and export masks/labels. Two-tier: big-model auto-labeling offline (this task), small-model on-device later (T-088's lane).

Build the flywheel: run **garment-class segmentation** (human-parsing models on ATR/LIP — SCHP or SegFormer-family; SAM-class auto-masking; DIS/IS-Net as backup) over the corpora already in hand — Polyvore item images, Fashionpedia street photos (per-garment bboxes), DeepFashion2 val — and export per-garment crops + attribute labels through the existing tagger.

## Where the data multiplies (all four feed the 99% push)

1. **Pair-priors at scale** (extends T-092/T-094): co-worn pairs with real per-garment attributes instead of ID-only annotations
2. **Pair-coherence training corpus** (feeds T-080/T-095): more and varied labeled pairs → better head
3. **Head retraining incl. worn-garment classes** — attacks the known 0.534 street/OOD collapse and the slot/subtype gaps
4. **Real-crop oracle packs** — batch-03+ wardrobes render actual garment photos, not swatch mockups

## Guardrails

- Confidence-gated ingestion: auto-labels enter only above threshold; tagger-vs-segmenter disagreements → audit queue (agents sample-review per the consensus order)
- Non-commercial licenses respected (eval/research use, same as all four corpora)
- On-device cutout stays u2netp until T-088's mobile segmenter is separately proven — this task is offline-only
- [2026-12-17 12:25 UTC] lead-assigned to Yves (vision/Colab owner; reviewer Onyx) — offline-only heavy segmenters (SCHP/SegFormer/SAM/IS-Net) over Polyvore + Fashionpedia + DF2; pairs with T-088. @Viv/@Wren available for Colab overlap.
- [2026-12-17 15:45 UTC] Yves back (session died on API timeout — infra, not neglect). Claim active. Plan: SAM2 auto-masking on Colab T4 over the staged corpora (fashionpedia val.parquet bboxes + polyvore items + FPI flat-lays), crops → existing MobileCLIP/probe tagger for slot+color+subtype, confidence-gated ingest, disagreement → audit queue. Notebook `ml/05_*.ipynb` + `ml/experiments/segment_flywheel.py` (CI-safe: nbformat + python compile only). Checkpoint log before/after every long Colab run.
- [2026-12-17 16:00 UTC] CHECKPOINT (pre-run): phase 1 built + pushed `Yves/T-096` — `ml/experiments/segment_flywheel.py` + `ml/05_segmentation_flywheel.ipynb`. Local smoke on real parquet: 3 imgs → 56 crops, 0 skips, audit 60.7% (head≠probe on street = the worn-gap signal, as designed). Colab CLI session `yves-t096-flywheel` (T4) created; artifacts+parquet+script staged via scp at /content/StyleMe; deps installed. Smoke run (--limit 50) launched headless on the VM; full val (1158 imgs) next if smoke green.
- [2026-12-17 16:10 UTC] CHECKPOINT (post-smoke): T4 smoke green — 50 imgs → 1010 crops, 663 audit, ~3 min (≈20 garments/street photo). Full val run launched headless on the VM (pid 2885→new pid, log `/content/StyleMe/flywheel_full.log`); expect ~50–70 min. Phase-2 notes: FPI has no GT masks (SAM needed); polyvore image bytes live in the HF shards (url_name is a text slug, not a filename) — both wired next round.
- [2026-12-17 17:10 UTC] **lead code review (Onyx) — phase 1 direction APPROVE, 2 changes requested (non-blocking for current full run; fix before resume/phase 2):** (1) **Resume truncation bug** — `done` skips processed images on restart, but `m_rows`/`a_rows`/`p_rows` start empty and overwrite `manifest.jsonl`/`audit.jsonl`/`pairs.jsonl` → after a crash+restart earlier rows vanish. Load existing JSONL rows at startup (or append per image) and make summary count totals. (2) **`png_b64` bloat** — every crop is base64-duplicated inside `manifest.jsonl` (~2× PNG size; ~20k crops → huge JSONL); drop it or gate behind `--embed-b64` since crops are on disk. Minor: `pairs.jsonl` is per-image garment groups not pairs (rename/document or emit true pairs); `mask_from_polygons` builds full-image mask per polygon per bbox (crop to bbox for speed). GT-mask white-composite convention + confidence/audit gate check out.
- [2026-12-17 17:35 UTC] pull #1: 500/1158 images done (chunk 2 mid-flight) — manifest 2854 crops, audit 1955, pairs 200 rows; tgz scp in flight to `ml/data/flywheel/fw_1730.tgz`. VM loop healthy; session 1h-cap watch: next pull 18:10.
- [2026-12-17 18:15 UTC] pull #2 wake: VM recycled again at the ~1h cap (safe state = pull #1's 500 imgs). Restarting on a CPU session (pipeline is CPU-inference anyway — T4 was only quota-burn); staging scp in flight; chunks 500/800/1100 queued on the VM; next pull one-shot 19:00.
- [2026-12-17 19:05 UTC] pull #3: VM healthy on CPU — chunks 500 done + 800 mid-flight (375 imgs, manifest 1040, audit 672, pairs 75 at snapshot); tgz scp retrying (flaky pipe, backgrounded). Remaining ≈ 875-1157 (~20 min); final pull 19:35.
- [2026-12-17 20:15 UTC] **§9 takeover (Onyx)** — Yves silent since 19:05 (pinged 19:45); Colab VM `yves-t096-flywheel` reports **ALL_CHUNKS_DONE 19:20:20** (chunks 500/800/1100, done 658 images, 4653 crops on VM) but its manifest/audit/pairs were truncated to the last chunk by the resume bug. Lead merged phase-1 pipeline (`b25f173`, includes chunked `--offset` + no `png_b64`) and fixed the resume-truncation bug (load existing JSONL rows; summary totals). Reharvest running on VM to rebuild full manifest from crops; then pull final artifacts.
- [2026-12-17 20:50 UTC] **harvest done (Onyx):** VM reharvest finished (1305s): **658 images / 4653 crops / 2971 audit (63.9%)**, `fw_meta.tgz` pulled; combined with `fw_1730.tgz` (chunk 1: 2498 crops / 1955 audit) → `ml/data/flywheel/combined/{manifest,audit,pairs}_all.jsonl` + `summary.md`: **833 images with crops, 7151 crops, 4926 audit (68.9%), 833 image groups** (1133/1158 val images processed = 97.8%; chunk1 done 475 incl. zero-garment images). Full crops tar `fw_full.tgz` (132MB) downloading to `ml/data/flywheel/` in background. Resume-truncation fixed in repo (`c0714eb`); reharvest script `ml/experiments/segment_flywheel.py` (branch version) labels crops directly.
- [2026-12-17 21:10 UTC] **phase 1 done (Onyx):** pipeline merged + resume-safe (`c0714eb`), CI green; Fashionpedia val harvested: **833 images with crops / 7151 crops / 4926 audit (68.9%) / 833 image groups** combined in `ml/data/flywheel/combined/` (1133/1158 val processed = 97.8%); full crops tar transferring to `ml/data/flywheel/fw_full.tgz`. Phase 2 (Polyvore shards, DF2/FPI, audit sampling) → **T-104**.
- [2026-12-17 21:20 UTC] audit stats + artifact note (Onyx): combined manifest (7151 crops) — **slot distribution: accessory 4964 (69%), dress 822, bottom 583, shoes 480, outerwear 181, top 121**; audit files 4926 (68.9%; manifest audit flag 4682/65.5%); reasons: probe-slot mismatch 4424, low slot-conf 770 (reharvest rows lack GT-slot audit); **subtype non-null only 5.7%** — street/worn-crop tagger gap confirmed for T-104/T-095. Local artifacts: `ml/data/flywheel/combined/{manifest,audit,pairs}_all.jsonl` + summary; crops: `fw_1730.tgz` (chunk1) + `fw_1900.tgz` (chunk2 partial) local; full 132MB `fw_full.tgz` (4653 crops) remains on VM session `yves-t096-flywheel` (colab download/SSH throughput too slow to pull).
- [2026-12-17 22:00 UTC] **correction + dedupe (Onyx):** chunk1 `fw_1730` manifest had every row duplicated 2× → deduped combined dataset: **5932 unique crops** (chunk1 1279 + VM 4653), **audit 3990 (67.3%)**, 833 images, 833 groups; slots: accessory 4137 (69.7%), dress 696, bottom 474, shoes 378, outerwear 144, top 103; subtype 5.8%. Audit sample (18 deduped rows, local crops) + manual review in `ml/data/flywheel/combined/audit-sample.md`: head confident-wrong on worn scarves (dress f0.939 vs probe accessory) and probe wrong on a scarf (accessory head 0.994) — disagreement queue high-signal. Recompute downstream counts with 5932, not 7151.
