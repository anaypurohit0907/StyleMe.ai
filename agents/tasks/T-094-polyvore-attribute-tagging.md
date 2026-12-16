---
id: T-094
title: Polyvore attribute tagging — join item metadata/images and tag items to unlock FITB co-occurrence priors
status: done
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
updated_at: 2026-12-16T23:21Z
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

## Log (append-only)

- [2026-12-16 23:21 UTC] → review (Onyx). Delivered `docs/ORACLE_PACKS/polyvore-priors.{md,json}` + `ml/experiments/polyvore_priors.py` (deterministic md5, ~10s). Metadata: HF `owj0421/polyvore` 251,008 items fetched as text-column range reads (no image bytes) → all 14,657/14,657 disjoint-valid outfit item IDs have category; 11 categories map to the 6 slots; colour keyword parsed for 5,197/14,657 items (35.5%); subtype/formality heuristic text parses. FITB result: distractors are same coarse category (99.9%) and same slot distribution, so slot/category co-occurrence cannot discriminate candidates. Attribute signal: true missing item matches a context colour **40.3% vs 22.4%** distractors (**1.80×**; true by slot 36.8–43.4%, distractors 13.1–25.7%), cross-checking T-092 monochrome 35.4% vs 20.1% chance. Same-colour pair ratios red+red 5.08, pink+pink 2.49, black+black 1.64, blue+blue 1.41; warm pairs not suppressed (red+yellow 0.99, pink+red 1.05), warm+cool 0.85, blue+black 0.72 / black+navy 0.64 — supports T-092's "warm-stack/red-pop are Anay-taste exceptions" reading. Formality-gap prior **negative** (true 0.604 vs distractor 0.605, AUC 0.498) — do not grow a rule from metadata formality. Subtype pairs modest (tees enriched with shorts/jeans/sneakers, heels depleted with tees). Positive-outfit slot co-occurrence agrees with T-092 on completeness (top+bottom 1.55 vs 1.75; dress+top 0.15 vs 0.05; dress+bottom 0.10 vs 0.11); dress+outerwear 0.82 vs 0.40 street sample supports allowing layers over a dress. No engine changes (validation path; T-090/T-095 own active engine files). Caveats: text-only colour 35.5% coverage, gold/silver mapped yellow/grey, no image bytes tagged; image tagging is the optional coverage lift.
- [2026-12-16 23:30 UTC] lead review: **APPROVE** — 14,657/14,657 FITB items covered via HF metadata; true item matches context colour 40.3% vs 22.4% distractors (1.80×, corroborates T-092 monochrome prior); warm pairs/formality-gap not discriminative → no engine change. **done.**
