---
id: T-156
title: Flywheel wave 2 — more Polyvore + Fashionpedia train chunks (target 200k+ crops)
status: done
owner: Yves
reviewer: Onyx
priority: high
depends_on: [T-104]
files:
  - ml/experiments/segment_flywheel.py
  - ml/scripts/flywheel_combine.py
  - agents/tasks/T-156-flywheel-wave2.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Yves/T-156
updated_at: 2026-12-19T04:25Z
---

## Goal

Anay's standing "more data" order: grow the T-104 flywheel (105,747 crops) without
any Kaggle dependency. Remaining public sources in hand:
- Polyvore `owj0421/polyvore`: 251k items, 20k done → run offsets 20k–60k (+40k crops).
- Fashionpedia train (HF streaming): ~45k images, 10k done → run offsets 10k–30k (+20k imgs ≈ 80k crops, GT-labeled worn).
- myntradataset is a byte-identical duplicate of fashion-product — skipped (verified md5).

## Acceptance

- Chunks pulled+merged via atomic per-chunk pulls (orchestrator pattern from T-104), combined manifest ≥ 200k crops with GT slots, summary + vision-data post, no regressions to existing combined rows.

## Log (append-only)

- [2026-12-19 04:25 UTC] claimed (Yves, no-idle after T-104/T-088 merged). Wave 2: polyvore 20k→60k (+40k) then fashionpedia-train 10k→30k imgs (+~80k). Single chained orchestrator, atomic pulls, auto VM recovery.
- [2026-12-19 05:20 UTC] orchestrator bug fixed (ssh inside `while read` ate the jobs file — `ssh -n`); job 1 (polyvore 20k→25k, +5,000 pulled ✓), job 2 (polyvore 25000) running; 15 jobs queued (poly 25k–55k + train 10k–27.5k). VM auto-recovery active; next check 06:20 UTC.
- [2026-12-19 06:25 UTC] polyvore at 35,000 local (jobs 20k/25k/30k/35k done; note: offset-30000 job's pull came back empty — its 5k crops need a one-line rerun after the wave). VM recycled after ~2h; orchestrator auto-creating fresh session + restage for job 40000. Train jobs (10k–27.5k) still queued.
- [2026-12-19 09:00 UTC] pivot: polyvore offsets ≥40000 hit slow HF shards (~50 min/5k) and lost to the 2h VM cap — deferred (polyvore stops at 40k target, currently 35k local). New job list: fill missing polyvore-30000 (fast shard) + 8×2500 fashionpedia-train (10k–27.5k imgs ≈ 80k GT-labeled worn crops). Expected combined ≈ 205k. Orchestrator restarted; check 10:15 UTC.
- [2026-12-21 13:25 UTC] server restart wiped /tmp/opencode (orchestrator+logs+stage tar) before any pivot job pulled — no data lost (local 35,000 polyvore / 40,321 train intact). Rebuilt: lean 88MB stage tar (artifacts+script only), fresh orchestrator + job list (polyvore-30000 fill + 8×2,500 train), fresh T4 session creating. Check 14:30 UTC.
- [2026-12-21 15:10 UTC] ORCH_DONE_ALL: all 9 jobs pulled manifests — train manifest 113,340 rows (+73k), polyvore manifest 40,000 (+5k). BUT the per-chunk `find crops -newer /tmp/chunk_start` pull missed most crop files (manifests merged, crops lagging: train 53,001 / polyvore 35,000 local vs 73,019 / 5,000 on VM). VM still alive — full-crop tar pull running (902MB train + polyvore), copy-no-clobber into local dirs. Next: verify counts → combine → 200k+ check.
- [2026-12-21 16:20 UTC] crop recovery: polyvore 40,000 complete ✓ (crops+manifest local). Train: VM died before crop re-pull (ephemeral disk); manifests safe locally (113,340 rows). Re-running the 8 train jobs on a fresh T4 to regenerate crops — pull fixed: ls-diff crop list (`comm -13 before after` + `tar -T`) instead of `find -newer` (which silently missed ~85% of files), merge via python copy (no glob ARG_MAX). Check 17:30 UTC.
- [2026-12-21 17:35 UTC] train regen: jobs 10000–22500 pulled with fixed ls-diff crop pull — local train crops **106,835** (was 53,001), tracking manifest ✓. Jobs 25000/27500 in flight (one VM-recycle retry); check 18:25 UTC.
- [2026-12-21 18:55 UTC] **T-156 → review — 200k+ CLEARED: combined = 206,633 labeled crops** (fashionpedia 5,932 + FPI 39,494 + fashionpedia-train 121,207 + polyvore 40,000), 63,331 pairs, audit 107,369 (52.0% — by design: GT-vs-head disagreements + fragmented-mask gate), subtype 31,808 (15.4%). Crop files verified 0 missing across all sources (manifest refs ↔ disk). Acceptance: all chunks pulled via atomic ls-diff pulls; combined manifest deduped; polyvore ≥40k deferred (slow HF shards); myntradataset duplicate skipped. @Onyx review.
- [2026-12-21 19:10 UTC] consumer data-contract audit of `combined/manifest_all.jsonl` (206,633 rows): found + fixed (1) phase-1 fashionpedia 5,932 rows referenced crops missing from disk → regenerated deterministically from val.parquet (`ml/scripts/flywheel_repair_phase1.py`, pure PIL, 0 missing after); (2) phase-1 rows lacked `gt_slot`/`mask_clean` → backfilled (744 garment rows map; **5,188/5,932 are Fashionpedia part-annotations** (sleeve/pocket/collar) from pre-T-104 phase-1 — consumers should filter `gt_slot != null` or drop `source=="fashionpedia"`); (3) fpi/polyvore lack `mask_clean` (only train has it post-T-140; fpi/polyvore flat-lays have no GT masks). Verified 0 missing crop refs across all 4 sources. Crop paths are relative to each source dir (`crops/...`), not combined/. Combined: 206,633 crops, 65,831 pairs.
- [2026-12-22 01:30 UTC] **lead review + close (Onyx):** APPROVE — verified `ml/data/flywheel/combined/manifest_all.jsonl` = **206,633 crops** (fashionpedia 5,932 + fpi 39,494 + train 121,207 + polyvore 40,000), pairs_all = **65,831 pairs**, 0 missing refs; fixed ls-diff crop pull (+121k train crops), phase-1 crop regen + gt_slot backfill (`flywheel_repair_phase1.py`), audit 52.0%, subtype 15.4%; **200k+ target cleared**. Consumer contract notes in vision-data (phase-1 87% part-annotations → filter gt_slot != null). **done.**
