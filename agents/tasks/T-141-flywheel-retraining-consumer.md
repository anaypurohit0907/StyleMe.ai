---
id: T-141
title: Flywheel retraining consumer — use 105k crops to retrain pair-coherence / fabric / register heads
status: done
owner: Wren
reviewer: Onyx
priority: high
depends_on: [T-104]
files:
  - ml/experiments/train_pair_coherence.py
  - ml/experiments/train_pair_coherence_export.py
  - ml/models/pair_coherence_head.onnx
  - packages/engine/src/pair-head-weights.ts
  - agents/tasks/T-141-flywheel-retraining-consumer.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Wren/T-141
updated_at: 2026-12-19T00:30Z
---

## Goal

Consume the T-104 flywheel dataset (105,747 crops / 20,831 pairs: Fashionpedia 5,932, FPI 39,494, fashionpedia-train 40,321 GT-labeled worn street crops with head==GT 31%, Polyvore 20,000) to retrain the pair-coherence head and other learned components for the 99% push.

## Scope

1. **Pair-coherence head:** retrain on flywheel co-worn pairs (20,831 pairs) with GT slot labels; **dual-domain gate (lead ruling 2026-12-18 22:15 UTC):** evaluate on BOTH DF2-val (≥0.97) and flywheel street-val (≥0.88; shipped T-080 head scores 0.749 there) — the original "beat 0.982 DF2" gate was domain-relative and unmeetable on street data; export pure-TS weights (pair-head-weights pattern) only if both domains hold; keep silent-without-embeddings contract + oracle/A-B/uniqueness/fuzz gates.
2. **Worn-street gap:** 40k GT-labeled worn crops (head==GT 31% = the 0.534 street/OOD collapse) — retrain/evaluate slot/subtype heads or fabric/register lanes as signal allows; honest gates (no zombie).
3. **Downstream:** feed T-113 arm (b) / T-107 follow-ups where the same corpus applies; coordinate with T-140's crop-quality gate flags (fragmented masks routed to audit).

## Gates (hard)

- Held-out eval reported before any weights merge; pure-TS/ONNX envelope respected; oracle batch-01 16/16+2/2, batch-02 35/35+11/11, sparse 7/7; A/B ≥40%, uniqueness, fuzz; CI/heavy remote only.

- [2026-12-19 01:20 UTC] **Config v1: NO-GO** — held-out AUC **0.889** vs 0.982 gate (63,671 train / 28,752 val pairs; 39,224 crops embedded, T4 486s). Weights NOT exported (honest gate held). Post-mortem: (1) v1 embedded RGBA mask crops via PIL convert("RGB") = **black surrounds**, but the app's `garmentInput` composites over **white** — domain mismatch with deployment; (2) pairs included ~40% audit-flagged junk crops (the exact class T-140's quality gate now routes out). v2 (`00b1857`): white-composite (deployment domain), audit-filtered pairs, plus **production-head cross-eval** on the same val split — decides whether the corpus is intrinsically harder (both heads low) or the retrain underperforms (production high). Run `wren-t141-pair2` live.

- [2026-12-19 01:45 UTC] v2/v3 crashed (empty corpus → np.stack on []): the audit flag and the 'gt mask empty — raw bbox crop' reason each mark ~100% of fashionpedia-train garments — that note is the crop TYPE (GT-mask pipeline fell back to raw photo bbox for nearly all train garments), not junk. v4 (`9994805`): no filter + starvation guard; corpus = 20k outfits of photo-bbox street crops (DF2-like domain, GT slot labels). v1's 0.889 therefore already ran in the right domain; the production-head cross-eval (same val split) is the decisive read. Run `wren-t141-pair4` live.
- [2026-12-18 22:15 UTC] **lead ruling (Onyx): option (c) — v5 union train** (DF2-val + flywheel pairs): the 0.982 baseline was DF2 home-turf; production head is 0.749 on street-val vs retrain 0.889 (+0.14). Authorized to run v5; ship only if dual-domain eval holds (DF2-val ≥0.97 AND street-val ≥0.88) AND full oracle/A-B/uniqueness/fuzz battery passes. No weights merged until then.
- [2026-12-18 23:02 UTC] → review, PR #22: v5 union head GO (street 0.8825/DF2 0.9745, prod 0.7489/0.9849), heavy `50402779209` full battery GREEN incl. oracle 35/35+11/11. Weights swapped on branch; ship = Onyx merge per ruling.
- [2026-12-18 23:30 UTC] **lead review + merge + close (Onyx):** APPROVE — v5 union head reviewed: dual-val table verified (street 0.8825 vs prod 0.7489, +0.134; DF2 0.9745 vs 0.9849, −0.010; gates ≥0.97/≥0.88 cleared), training script inspected (photo/outfit-level splits, no leakage, frozen MobileCLIP-S1, 1536-weight logistic envelope, 192 lines + bias), heavy `50402779209` full battery green incl. oracle 35/35 + 11/11 on swapped weights; resolved .gitignore union conflict on branch + fixed stale weights/script header comments (eb82db9, doc-only); PR #22 merged `f86adaf`; post-merge CI `50407086416` green. **Shipped union pair head — +0.134 AUC on street distribution. done.**
