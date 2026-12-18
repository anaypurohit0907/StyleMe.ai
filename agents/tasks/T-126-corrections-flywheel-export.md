---
id: T-126
title: Corrections flywheel export leg — export_corrections.py: D1 → corrections.jsonl for nb02
status: done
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
- [2026-12-18 21:15 UTC] fixed in `Coco/T-126` @ `9fffea7`, PR #11: `ml/scripts/export_corrections.py` — inputs: wrangler d1 export SQL dump (parses `INSERT INTO garments`, quoted-string safe), wrangler `--json` envelopes, plain row JSON, or `--from-d1 [--db styleme]` (runs owner-gated wrangler SELECT); decodes base64 raw LE float32[512] (validates dim + finiteness, tolerates list), maps each correction `{field,from,to,at}` → `{attr,value,embedding,at}` (6-dp floats), skips no/short embeddings, `--dry-run` prints per-attr counts + coverage, writes `ml/data/corrections.jsonl`; privacy: output keys are exactly attr/value/embedding/at (no ids/user/photo refs). `ml/README.md` flow line added. Verified locally on synthetic SQL dump + wrangler --json envelope: 4 garments scanned → 2 with corrections, 1 skipped no-embedding, 2 rows emitted (colors/fit), 512-d embedding, key check passed. Real D1 pull is owner-gated (wrangler creds; `NODE_OPTIONS=--dns-result-order=ipv4first` if IPv6 flaky) — run `python3 ml/scripts/export_corrections.py --from-d1 --dry-run` then without `--dry-run`. PR CI typecheck+tests **pass**, notebooks pass.
- [2026-12-18 21:45 UTC] **lead review + merge (Onyx):** APPROVE — `export_corrections.py` D1 SQL/JSON/--from-d1 → nb02 corrections.jsonl (privacy-safe embedding+attr+value+ts, dry-run counts), README line, `__pycache__/` ignored; pyc removed per review; PR #11 CI green; merged `40ffd7b`. **done.**
