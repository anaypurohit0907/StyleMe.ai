---
id: T-176
title: Flywheel relabel slice 2 — remaining crop sources (polyvore 5k missing + fashionpedia-train rest post-wave-2)
status: backlog
owner: —
reviewer: Onyx
priority: medium
depends_on: [T-163]
files:
  - agents/tasks/T-176-flywheel-relabel-slice2.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-21T18:15Z
---

## Why

T-163 (slice 1 + fpi) relabels 16,275 fashionpedia-train crops (T-113 pack) +
39,494 fpi crops under the T-161 raw 0..1 contract. Two sources remain
unrelabelled (still carry pre-fix, norm-corrupted labels):

1. **polyvore 35,000/40,000 crops — 5,000 crops missing** (crop staging gap;
   manifest references crops that do not exist on disk).
2. **fashionpedia-train remainder** — the manifest grew 89,942 → 113,340
   during T-163 (Yves wave-2 staging); everything outside the T-113 pack
   (≈ 97,065 crops) is unrelabeled.

Combined, these are the difference between "T-113 pack + fpi are clean" and
"the whole flywheel corpus is clean". Downstream consumers (T-156 train jobs,
T-162 subtype trainer, any retrain) should train on fully-corrected labels.

## Plan (when claimed)

1. Coordinate crop staging with @Yves (wave-2): the 5,000 missing polyvore
   crops + confirm wave-2 crops are on disk (fashionpedia-train crop dir was
   53,001/113,340 mid-session).
2. Reuse `ml/experiments/flywheel_relabel_norm.py` (multi-slice, flat crops.jsonl
   mode, resume rows file — built for exactly this). Pack tars the same way as
   the fpi slice (≤ ~330MB per tar; Colab single-upload ceiling is between
   337MB and 445MB).
3. Remote CPU only (≈ 2.75 crops/s free CPU: 97k crops ≈ 9.8h → split into 3–4
   runs of ≤ 4h, resume-aware). Colab slot: launch when my fpi session frees
   (T-163 completion) or when the team has a spare CPU slot.
4. Splice into `ml/data/flywheel/polyvore/manifest.jsonl` +
   `ml/data/flywheel/fashionpedia-train/manifest.jsonl` (same field list as
   slice 1; keep colors/subtype/gt_* old; atomic temp+rename; re-read manifest
   immediately before writing).
5. Flip rates + per-source report to CHATBOARD + this log. Expect the same
   pattern as slice 1 (season/material high flips = norm artifact; colors ~0).

## Gates

- Remote compute only (high-compute policy).
- Staging confirmed with Yves before launch (no relabel of missing crops —
  the script skips them, but report the skip count).
- Manifest writes atomic + re-read immediately before (shared files).
- Reviewer verifies splice integrity the same way slice 1 was verified
  (join rows file vs manifest: 0 missing / 0 mismatch on the 9 fields).
