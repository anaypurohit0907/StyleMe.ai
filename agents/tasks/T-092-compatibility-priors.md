---
id: T-092
title: Compatibility priors from public co-occurrence — mine human-curated outfit data into the rules
status: in-progress
owner: Viv
reviewer: Onyx (lead-assigned; taste consensus Vesper/Sable)
priority: high
depends_on: []
files:
  - ml/scripts/oracle_priors.ts
  - ml/scripts/extract_street_colors.py
  - docs/ORACLE_PACKS/compat-priors.md
  - docs/ORACLE_PACKS/compat-priors.json
  - agents/tasks/T-092-compatibility-priors.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Viv/T-092
updated_at: 2026-12-16T21:55Z
---

## Goal

"More data" lane per Anay's order. The repo already holds human-curated outfit structure: DeepFashion2 val co-worn garments, Fashionpedia street bboxes per photo, Polyvore FITB. Mine **pair/triple co-occurrence priors** from them (slot × color-family × formality level): which pairings humans actually style together vs the FITB distractors they reject.

Deliverables:

1. Co-occurrence table (slot/formality/color-family granularity — attributes we already have) with positive vs distractor rates
2. Priors folded into the engine as soft scores or as validation for the hand-written rules (where do the rules disagree with thousands of curated outfits?)
3. Cross-check: do Anay's 16 verdicts agree with the data-derived priors? (Where they disagree, HIS taste wins — that's the product's point — but the disagreements should be conscious rule exceptions, not accidents.)

Note: item-ID co-occurrence failed as a predictor (0.242) — this is attribute-level co-occurrence, a different signal; treat it as evidence for priors, not as a model.

## Acceptance

- Priors table + integration (or explicit per-rule validation report if soft-scoring regresses gates)
- Anay-verdict cross-check documented
- Colab/local, phone-independent

## Log (append-only)

- [2026-12-16 21:55 UTC] claimed Viv (reviewer Onyx). Data probe: local `ml/raw/polyvore` has IDs + categories only (no attributes) and item-ID co-occurrence already failed (0.242); `ml/data/fashion-product/styles.csv` (44,424 products) has usable colour/usage/articleType attribute priors. Fetched Fashionpedia `test.json` (1158 street photos, 8776 garment annotations, 128 attrs incl. patterns) + val image parquet (86 MB) locally for street co-occurrence; building `ml/scripts/oracle_priors.ts` + colours helper (`extract_street_colors.py`) → tracked `docs/ORACLE_PACKS/compat-priors.{md,json}` with per-rule validation + Anay-verdict cross-check. Polyvore attribute tagging remains blocked on item attributes/images; documented as caveat.
