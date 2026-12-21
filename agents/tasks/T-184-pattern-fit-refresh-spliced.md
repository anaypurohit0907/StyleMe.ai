---
id: T-184
title: Pattern/fit refresh for the 55,769 already-spliced flywheel crops (ran pre-T-171 → constants)
status: backlog
owner: —
reviewer: Onyx
priority: medium
depends_on: [T-171, T-176]
files:
  - agents/tasks/T-184-pattern-fit-refresh-spliced.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-22T03:50Z
---

## Why

T-163 spliced 55,769 crops (slice 1: 16,275 fashionpedia-train + fpi: 39,494)
on 2026-12-21, but BOTH runs used the pre-T-171 `segment_flywheel.py`
(T-171 PR #40 merged `6af80b69` AFTER the fpi run started ~15:30 UTC).
Consequence (Rei's 19:15 warning, confirmed against current main): those rows
carry `pattern=solid` / `fit=regular` constants — the caller-key bug's
fallbacks — while the 137k-crop T-176 relabel (Sable) runs POST-T-171 and
will write real values. Corpus would be inconsistent: 137k real + 55,769
constant.

## Plan (when claimed)

1. Re-run `ml/experiments/flywheel_relabel_norm.py` over the two EXISTING
   packs (no repacking needed):
   - slice 1: `t163_bundle.tar` (337MB, /tmp/opencode or rebuild) — 16,275 crops
   - fpi: `t163_fpi_meta.tar` + `t163_fpi_pack_{a,b}.tar` (/tmp/opencode, 337MB total)
   - Bundle MUST carry the current main `ml/experiments/segment_flywheel.py`
     (verify `zero_shot(e, "patterns")` / `"fits"` present — Rei's check) +
     verify first ~50 rows show pattern variance before letting it run.
   - Fresh OUT names (e.g. flywheel_relabel_t184_slice1 / _fpi) so resume rows
     don't collide with the T-163 rows files.
2. Splice ONLY pattern + fit into
   ml/data/flywheel/fashionpedia-train/manifest.jsonl (16,275 rows) and
   ml/data/flywheel/fpi/manifest.jsonl (39,494 rows) — everything else is
   already current. Same atomic re-read-verify protocol.
3. Runtime: 55,769 crops ≈ 5.7h free CPU (2 runs) or ~40 min on a T4.

## Gates

- Remote compute only.
- Sequence after T-176's 137k runs (same script, same session pattern;
  avoids slot churn + the T-176 runs are the bigger job).
- Verify slice-1 pack still matches current manifest crops before splicing
  (the train manifest has grown since — splice by crop match, skip misses).
