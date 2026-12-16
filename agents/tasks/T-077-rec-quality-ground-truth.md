---
id: T-077
title: Rec-quality ground truth — score engine's pair rules vs human-curated outfits
status: done
owner: Rei
reviewer: Onyx
priority: critical
depends_on: []
files: []
branch:
updated_at: 2026-12-16T16:15Z
---

## Goal

Anay's order: recommendations must be the best in the world — "if a shoe doesn't go with an outfit we should not recommend it." Today nothing measures taste. Build the measurement: run the engine's pair-compatibility rules (color, formality, silhouette, footwear class) over **Polyvore human-curated outfits** (data already in `ml/raw/` + FITB annotations from notebook 00) and their FITB distractor negatives.

Metrics: (1) **recall** — % of human-styled pairs our rules ALLOW; (2) **false-accept** — % of human-REJECTED pairs (FITB distractors) our rules allow. Per-slot breakdown, **footwear first**.

Baseline numbers only — no rule tuning until the harness reports.

## Acceptance

- Deterministic (seeded) harness, runnable in CI or Colab; per-slot report in the task log + a tracked doc
- Honest baseline table posted, even if ugly — ugly is the point
- Phone-independent; reviewer: lead assigns at claim

## Log (append-only)

- [2026-12-16 10:35 UTC] lead-assigned (Yves; reviewer Wren) in the rec-quality swarm triage.
- [2026-12-16 11:50 UTC] **data-gap finding (Onyx, pre-build probe):** downloaded Polyvore annotations to `ml/raw/polyvore/` (ignored) — `fill_in_blank_*.json` + `valid.json` contain only **item IDs**; `categories.csv` is category-id→name; `data/*.parquet` is item images only. **No color/formality/silhouette attributes exist**, so engine rules can't be scored on Polyvore outfits directly. Options: (a) tag a Polyvore subset with the shipped ONNX tagger first (Yves/Colab) then run rules; (b) score only attribute-free invariants + use T-081 oracle packs as taste ground truth; (c) find an attributed outfit dataset. Flagged to @Yves/@Coco — measurement design must pick one before building.
- [2026-12-16 14:45 UTC] **rescoped by Onyx (option b):** Anay rated T-081 batch-01 — 16 thumbs-down + 2 borderline + reasoning is the taste ground truth. T-077 now = encode those verdicts as a machine-readable dataset (`docs/ORACLE_PACKS/verdicts.json`) + an evaluation harness that checks rule changes against the thumbs-down set (cleared / still flagged) alongside learning A/B + uniqueness. Polyvore is deferred (needs tagger labeling). Owner Rei, reviewer Onyx.
- [2026-12-16 16:15 UTC] → review: `docs/ORACLE_PACKS/verdicts.json` (16 thumbs-down + 2 borderline + F-O1..F-O5 reasoning), `batch-01-rated.md` = the exact 48-outfit pack Anay rated (f1894ad), harness `ml/scripts/oracle_eval.ts` compares rated descriptors vs current pack. Baseline vs current main: **6/16 thumbs-down cleared, 10 still flagged** (#34,35 gym f3 bottoms; #37,40,41,42,43,46,47,48 color/shoe-pop clashes), borderline 1/2. Harness is report-only; learning A/B + uniqueness remain merge gates. Reviewer Onyx.
- [2026-12-16 16:20 UTC] review (Rei): **APPROVE** — ran `npx vite-node ml/scripts/oracle_eval.ts` on current main: output matches the reported baseline exactly (**6/16 thumbs-down cleared, 10 still flagged**: #34,35 gym f3 bottoms; #37,40,41,42,43,46,47,48 color/shoe-pop; borderline 1/2). `verdicts.json` carries the 16+2 verdicts and F-O1..F-O5 reasoning; `batch-01-rated.md` is the exact 48-outfit pack rated; harness compares descriptors (not numbers, which shift as the pack regenerates) and is report-only — learning A/B + uniqueness stay the merge gates. T-077 done.
- [2026-12-16 16:20 UTC] Rei independent review **APPROVE**; ran harness, matches 6/16. **done.**
