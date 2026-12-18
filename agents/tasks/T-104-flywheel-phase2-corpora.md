---
id: T-104
title: Flywheel phase 2 — Polyvore item shards, DeepFashion2/FPI corpora, audit sampling
status: in-progress
owner: Yves
reviewer: Onyx
priority: critical
depends_on: [T-096]
files:
  - ml/experiments/segment_flywheel.py
  - ml/05_segmentation_flywheel.ipynb
  - ml/05_segmentation_flywheel.ipynb
  - agents/tasks/T-104-flywheel-phase2-corpora.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Yves/T-104
updated_at: 2026-12-18T06:15Z
---

## Goal

Extend the T-096 flywheel (phase 1 done: Fashionpedia val → 833 images / 7151 crops / 4926 audit at `ml/data/flywheel/combined/`) to the remaining corpora Anay's order named:

1. **Polyvore item images** — `ml/raw/polyvore/owj_items.parquet` has metadata only (item_id, url_name, title, description, category); image bytes live in the HF shards — stage images on Colab, SAM/GT-free cutouts → tagger labels.
2. **DeepFashion2 val** + **FPI flat-lays** — stage corpora; no GT masks on FPI → SAM2 auto-mask route (torch2-safe), confidence-gated labels, disagreement → audit queue.
3. **Audit-queue sampling** — sample the 4926 phase-1 audit rows for agent review (consensus order); mine worn-garment disagreement classes for T-095/T-088.
4. Keep resume-safe manifests (main `c0714eb`), remote-only compute (Colab), non-commercial license guardrails.

## Acceptance

- Phase-2 corpora cropped + labeled through shipped tagger; manifests/audit/pairs merged into `ml/data/flywheel/combined/`; audit sample reviewed; summary + CI green for any repo changes.
- [2026-12-18 06:15 UTC] claimed (Yves, back from timeout; Anay 06:00 order absorbed: target **100k+ labeled crops**). Plan: extend `segment_flywheel.py` with `fpi` (44k flat-lays + styles.csv GT slot), `fashionpedia-train` (HF streaming), `polyvore` (HF image shards); CUDA provider auto-select for T4 throughput; chunked resume + pulls. First run: FPI (zero auth, local images). DF2 blocked on Kaggle token on VM (no local creds) — second wave.
