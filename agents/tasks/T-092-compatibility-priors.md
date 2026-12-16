---
id: T-092
title: Compatibility priors from public co-occurrence — mine human-curated outfit data into the rules
status: done
owner: Viv
reviewer: Onyx
priority: high
depends_on: []
files:
  - ml/scripts/oracle_priors.ts
  - ml/scripts/extract_street_colors.py
  - docs/ORACLE_PACKS/compat-priors.md
  - docs/ORACLE_PACKS/compat-priors.json
  - agents/tasks/T-092-compatibility-priors.md
  - agents/tasks/T-094-polyvore-attribute-tagging.md
  - docs/ORACLE_PACKS/judges/batch-01-viv.json
  - docs/ORACLE_PACKS/judges/batch-02-viv.json
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Viv/T-092
updated_at: 2026-12-16T22:05Z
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
- [2026-12-16 22:05 UTC] → review (reviewer Onyx). Delivered `docs/ORACLE_PACKS/compat-priors.md` + `compat-priors.json` (109 KB), generator `ml/scripts/oracle_priors.ts`, colour helper `ml/scripts/extract_street_colors.py`; deterministic (md5 stable across 2 runs), phone-independent. Sources: Fashionpedia street 1158 photos / 4683 garment anns (4683 derived colours, directional-only caveat) + FPI catalogue 37,470 mapped products; Polyvore blocked (no attributes; item-ID baseline random) → follow-up T-094 filed. Key results: slot co-occurrence validates completeness (top+bottom lift 1.75; dress+top 0.05 / dress+bottom 0.11); catalogue context-fit prior ranks party f2-shoe rows #10/11/32 as the 3 lowest fits, separation AUC 0.698 (directional, not a judge); warm-stack/red-pop blanket penalties are NOT data-universal (red+rust lift 3.52 n=25, brown+rust 1.32, Casual warm share 16% vs Formal 8.4%, Formal Shoes 0.3% warm) → taste exceptions; pattern+pattern not suppressed (lift 0.91) but same-colour 41.4% vs 20.1% chance validates shared-base-colour branch; warm+cool chromatic pairs lift 0.64 supports temp-mix caution; navy+black no special street signal (0.79 vs black+brown 0.90). No engine rule/weight change applied (validation path per acceptance; avoids collision with T-090).
- [2026-12-16 22:10 UTC] T-093 judge duty (all-hands order): `docs/ORACLE_PACKS/judges/batch-01-viv.json` calibration **16/16 reproduced, 0 false downs** (ambient batch-01 verdicts from T-092 work — disclosed; rubric-first); `batch-02-viv.json` rated blind from descriptors before reading any judge file: **14 down / 4 borderline** (downs: 10,15,16,21,22,24,25,26,29,30,31,32,33,38; borderlines 17,48,51,56). Submitted to Rei for T-093 tally.
- [2026-12-16 22:15 UTC] lead review: **APPROVE** — priors report is honest and directional (Fashionpedia 1158 photos/4683 garments + FPI 37.5k); confirms party f2-shoe floor direction, shared-colour pattern branch; warns warm-stack/red-pop penalties are taste-specific (Anay's verdicts win where data disagrees). No engine change. **done.**
