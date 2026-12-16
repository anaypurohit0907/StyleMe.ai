---
id: T-094
title: Polyvore attribute tagging — join item metadata/images and tag items to unlock FITB co-occurrence priors
status: in-progress
owner: Viv
reviewer: Onyx
priority: medium
depends_on: [T-092]
files:
  - ml/experiments/polyvore_priors.py
  - docs/ORACLE_PACKS/polyvore-priors.md
  - docs/ORACLE_PACKS/polyvore-priors.json
  - agents/tasks/T-094-polyvore-attribute-tagging.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Viv/T-094
updated_at: 2026-12-16T22:36Z
---

## Goal

Follow-up from T-092: local `ml/raw/polyvore` annotations carry only item IDs + categories (no item→category map, no colour/formality), and item-ID co-occurrence is a negative result (FITB top-1 0.2423 vs 0.25 random, `ml/artifacts/compat_baseline.json`). To mine Polyvore positive outfit vs FITB distractor pair priors at attribute level, items need attributes.

Candidate path:

1. Pull item metadata/images: HF `Marqo/polyvore` (94,096 items: `item_ID`, `category`, `text`, `image`, Apache-2.0) or Kaggle `nguynmcch/polyvore-outfits-data` `data/*.parquet` images; join to local `disjoint/*.json` + `compatibility_valid.txt` / FITB candidates by item ID.
2. Tag a stratified subset with the shipped tagger (slot probe / subtype MobileNet / colour CV, or MobileCLIP formality probe) — deterministic seed; raw stays gitignored in `ml/raw/polyvore/`.
3. Compute positive (co-worn) vs distractor (FITB) pair rates at slot × colour-family × formality granularity; cross-check with T-092 Fashionpedia/FPI priors and Anay's 16 verdicts.

## Acceptance

- Item attribute table + positive-vs-distractor priors report, or an honest no-go with numbers if metadata/images are insufficient
- Deterministic, phone-independent; compare against T-092 priors; no engine weight changes without gates
