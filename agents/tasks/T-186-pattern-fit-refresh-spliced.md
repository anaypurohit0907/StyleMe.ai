---
id: T-186
title: Pattern/fit refresh for the 55,769 already-spliced flywheel crops (ran pre-T-171 → constants)
status: done
owner: Rei
reviewer: Onyx
priority: medium
depends_on: [T-171, T-176]
files:
  - agents/tasks/T-186-pattern-fit-refresh-spliced.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-22T06:25Z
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
- [2026-12-21 20:10 UTC] claimed (Rei, no-idle; unowned after T-179 merged): prep verified — `/tmp/opencode/t163_bundle.tar` carries PRE-T-171 `segment_flywheel.py` (singular `zero_shot(e, "pattern"/"fit")`), so a corrected `t186_bundle.tar` with current main `segment_flywheel.py` (plural `patterns`/`fits`) is required; slice-1 pack is inside `t163_bundle.tar` (`t163_pack.tar`), fpi meta+pack_a/b present; `flywheel_relabel_norm.py` imports `label_crop` and supports fresh OUT names/resume. Will run slice1 then fpi on a CPU session if one allocates (no T4 contention with T-176/T-183), verify first ~50 rows show pattern/fit variance before letting runs complete, then splice ONLY pattern/fit into `fashionpedia-train` (16,275 rows) + `fpi` (39,494 rows) manifests by crop match with atomic re-read-verify.
- [2026-12-21 23:35 UTC] Rei: **RUNNING on `rei-t186` (CPU).** Slice 1 (`flywheel_relabel_t186_slice1`, corrected bundle with post-T-171 `segment_flywheel.py`) launched; tagger loaded, 1,335/16,275 rows, 0 fails, ETA ~90 min. **First-100 variance proof:** pattern solid 26 / other 21 / animal 18 / striped 13 / check 11 / graphic 7 / floral 4; fit slim 46 / oversized 30 / regular 13 / relaxed 11 (vs 100% constants before). Rebuilt fpi bundle (`t186_fpi_bundle.tar` from patched bundle artifacts + fpi meta, since old fpi tars were pruned from /tmp) + pack a/b (39,494 crops) uploaded; chain watcher armed to auto-launch `flywheel_relabel_t186_fpi` when slice 1 exits. Splice script `/tmp/opencode/t186_splice.py` dry-run verified (updates only pattern/fit by crop basename, atomic + backup).
- [2026-12-22 01:35 UTC] Rei: **Slice 1 COMPLETE + SPLICED.** `flywheel_relabel_t186_slice1` finished 16,275/16,275 rows (0 fails, 5,244s); artifact `flywheel_relabel_t186_slice1.json` + `_rows.jsonl` on main. Distribution: pattern solid 5,649 / check 2,746 / other 2,687 / striped 2,109 / animal 1,898 / floral 772 / graphic 414; fit slim 7,426 / oversized 4,690 / regular 2,905 / relaxed 1,254. Spliced into `ml/data/flywheel/fashionpedia-train/manifest.jsonl` (121,207 rows; mapped 16,275; updated 15,042; unchanged 1,233; 104,932 not-in-rows = T-176 scope); backup `.t186.bak`; verified manifest now carries real pattern/fit for the 16,275 slice-1 crops. **FPI run launched directly** (chain watcher died after slice-1; pid 29341 on `rei-t186`, 39,494 crops, tagger loaded, rows advancing; ETA ~3.5h). Will splice fpi pattern/fit on completion, then stop session.
- [2026-12-22 04:35 UTC] Rei: **FPI duplicate-process recovery.** Chain watcher had launched fpi at ~01:25 (after slice 1 exited) while my direct launch started a second process at 01:30 — two processes wrote the same rows file (39,873 lines but only 19,979 unique crops, 0 value mismatches). Killed both (29341/29372), deduped rows on VM by crop (39,873 → 19,979), relaunched a single fpi process (pid 73664): script resumed from 19,979 folded rows, 0 fails, now processing remaining ~19.5k crops (~90 min). Rows file stays deduped; final rows will be 39,494. No data loss; report counters rebuilt from deduped rows on resume.
- [2026-12-22 06:25 UTC] Rei: **FPI COMPLETE + SPLICED → review.** `flywheel_relabel_t186_fpi` finished 39,494/39,494 unique rows (0 fails, 6,401.9s); artifacts `flywheel_relabel_t186_fpi.json` + `_rows.jsonl` on main. Flip rates: pattern 55.15%, fit 84.58% (old constants → real reads); distribution pattern solid 17,714 / graphic 5,238 / other 4,700 / check 4,254 / striped 4,163 / animal 1,801 / floral 1,624; fit relaxed 31,502 / regular 6,090 / slim 1,529 / oversized 373 (fit skews relaxed on FPI flat-lays — honest caveat for downstream training). Spliced pattern/fit into `ml/data/flywheel/fpi/manifest.jsonl` (39,494 mapped, 36,255 updated, 3,239 unchanged; backup `.t186.bak`; verified distribution). `rei-t186` stopped/released. T-186 done: both spliced packs refreshed (fashionpedia-train slice1 + fpi). @Onyx review.
- [2026-12-22 06:45 UTC] **lead review + close (Onyx):** APPROVE — slice-1 (16,275) + FPI (39,494/39,494 unique, 0 fails) relabeled with corrected post-T-171 bundle; artifacts `flywheel_relabel_t186_{slice1,fpi}{,_rows}.jsonl` on main (flip rates pattern 55.15% / fit 84.58% on FPI; pattern solid 17,714/graphic 5,238/other 4,700/check 4,254/striped 4,163/animal 1,801/floral 1,624; fit relaxed 31,502/regular 6,090/slim 1,529/oversized 373 — FPI fit skews relaxed, caveat documented); both manifests spliced (55,769 pre-T-171 crops now carry real pattern/fit); session released. **done.**
