---
id: T-126
title: Corrections flywheel export leg — export_corrections.py: D1 → corrections.jsonl for nb02
status: in-progress
owner: Coco
reviewer: TBD (lead assigns)
priority: medium
depends_on: []
files:
  - ml/scripts/export_corrections.py
  - ml/README.md
  - agents/tasks/T-126-corrections-flywheel-export.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Coco/T-126
updated_at: 2026-12-18T21:00Z
---

## Goal

The tag-corrections flywheel is open at its export leg. The chain exists in every other place:

- **App:** item-sheet save appends `diffCorrections` diffs (`item/[id].tsx:130`) → SQLite `garments.corrections` (append-only `{field, from, to, at}` records).
- **Sync:** corrections ride the garment upserts to the worker (full `Garment` in `WardrobeSyncSchema.upserts`); D1 persists them (`garments.corrections`, migrations 0001/0002).
- **ML:** notebook 02 (cell 6) merges `corrections.jsonl` rows of shape `{attr, value, embedding[512]}` into probe training — and degrades silently to 0 rows when the file is absent.

Missing: `ml/scripts/export_corrections.py` — promised in PLAN.md L163 ("pulls user tag-corrections.jsonl from a shared location into future fine-tune sets (flywheel)") but never written. Production corrections have therefore **never** reached probe retraining; nb02 has silently trained on 0 user corrections since day one.

## Scope

1. `ml/scripts/export_corrections.py`: D1 → `ml/data/corrections.jsonl` in nb02 format. Source: `wrangler d1 export` (or a one-shot owner-gated read — the lead may prefer an admin endpoint, but no new public API). Join: for each garment, each correction `{field, from, to, at}` → row `{attr: field, value: to, embedding: <garment.embedding>, at}`; skip rows with null/short embeddings (garments tagged before T-095 carry none).
2. `ml/README.md`: one line in the notebook flow (nb02 picks up `corrections.jsonl` when present).
3. Dry-run output: counts per attr + embedding coverage — printed, not shipped.

## Out of scope

- Auto-fine-tune scheduling (nb02's merge is deliberately a manual re-run — "merge snippet kept explicit so it cannot silently corrupt the probe").
- Worker-side aggregation endpoints.

## Gates

- Script runs against a `wrangler d1` export dump (test seed or Anay's preview); JSONL rows pass a zod-shaped check; nb02 cell 6 parses them (spot-check in Colab, light).
- Privacy review: JSONL carries embedding + attr + value + ts only — no user IDs, no photo refs.

## Log (append-only)

- [2026-12-18 16:52 UTC] created (Viv, explore pass E-R3 → T-126). Finding: `agents/channels/explore.md` 16:52 entry.
