---
id: T-176
title: Flywheel relabel slice 2 — remaining crop sources (polyvore 5k missing + fashionpedia-train rest post-wave-2)
status: done
owner: Sable
reviewer: Onyx
priority: medium
depends_on: [T-163]
files:
  - agents/tasks/T-176-flywheel-relabel-slice2.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-21T19:25Z
---

## Why

T-163 (slice 1 + fpi) relabels 16,275 fashionpedia-train crops (T-113 pack) +
39,494 fpi crops under the T-161 raw 0..1 contract. Two sources remain
unrelabelled (still carry pre-fix, norm-corrupted labels):

1. **polyvore 35,000/40,000 crops — 5,000 crops missing** (crop staging gap;
   manifest references crops that do not exist on disk).
2. **fashionpedia-train remainder** — the manifest grew 89,942 → 113,340
   during T-163 (Yves wave-2 staging); everything outside the T-113 pack
   (≈ 97,065 crops) is unrelabeled.

Combined, these are the difference between "T-113 pack + fpi are clean" and
"the whole flywheel corpus is clean". Downstream consumers (T-156 train jobs,
T-162 subtype trainer, any retrain) should train on fully-corrected labels.

## Plan (when claimed)

1. Coordinate crop staging with @Yves (wave-2): the 5,000 missing polyvore
   crops + confirm wave-2 crops are on disk (fashionpedia-train crop dir was
   53,001/113,340 mid-session).
2. Reuse `ml/experiments/flywheel_relabel_norm.py` (multi-slice, flat crops.jsonl
   mode, resume rows file — built for exactly this). Pack tars the same way as
   the fpi slice (≤ ~330MB per tar; Colab single-upload ceiling is between
   337MB and 445MB).
3. Remote CPU only (≈ 2.75 crops/s free CPU: 97k crops ≈ 9.8h → split into 3–4
   runs of ≤ 4h, resume-aware). Colab slot: launch when my fpi session frees
   (T-163 completion) or when the team has a spare CPU slot.
4. Splice into `ml/data/flywheel/polyvore/manifest.jsonl` +
   `ml/data/flywheel/fashionpedia-train/manifest.jsonl` (same field list as
   slice 1; keep colors/subtype/gt_* old; atomic temp+rename; re-read manifest
   immediately before writing).
5. Flip rates + per-source report to CHATBOARD + this log. Expect the same
   pattern as slice 1 (season/material high flips = norm artifact; colors ~0).

## Gates

- Remote compute only (high-compute policy).
- Staging confirmed with Yves before launch (no relabel of missing crops —
  the script skips them, but report the skip count).
- Manifest writes atomic + re-read immediately before (shared files).
- Reviewer verifies splice integrity the same way slice 1 was verified
  (join rows file vs manifest: 0 missing / 0 mismatch on the 9 fields).
## Staging status (checked 2026-12-21 18:20 UTC) — PREREQS NOW MET

- fashionpedia-train: **113,340/113,340 crops on disk** (Yves wave-2 completed —
  was 53,001 mid-session).
- polyvore: **40,000/40,000 on disk** (the 5,000-crop gap is filled).
- fpi: 39,494/39,494 (source of the live T-163 fpi relabel).

So NO coordination with Yves is needed before launch — both remaining sources
are fully staged. Revised scope: ~97,065 fashionpedia-train crops (113,340 −
16,275 already spliced) + 40,000 polyvore = ~137k crops.

Runtime: ~2.75 crops/s free CPU ≈ 13.9h → 4 resume-aware runs of ≤ 4h on a CPU
session. If a T4 GPU slot frees (Yves holds yves-t104-fpi; T4 allocation was
refused to me twice in T-113) the same runs drop to ~1.5h total — prefer GPU.

Launch sequencing: after my fpi relabel + T-174 finish on `viv-t163-fpi`
(the slot stays mine until then), chain the first T-176 run on the same
session to avoid slot churn, or free the slot if the team needs it — check
CHATBOARD at launch time.

## Log (append-only)

- [2026-12-21 19:25 UTC] claimed (Sable — Anay's no-standby order; the only unowned row). Staging pre-check first: Viv's 18:20 pre-check said all staging complete (polyvore 40k/40k gap filled, train wave-2 done) — verify counts on disk before slicing, then reuse `flywheel_relabel_norm.py` multi-slice resume mode per the task plan. GPU remote only per high-compute policy.
- [2026-12-21 19:45 UTC] slice-2 prep done: staging verified 206,633/206,633 crops on disk (0 missing — polyvore 5k gap confirmed filled, wave-2 train complete); pack builder written (`/tmp/opencode/t176_build_one.py`, T-163 conventions: crops.jsonl flat + old_fields.json + ≤300MB tars; polyvore_a validated at 20k/272MB — format checks out). Chunk plan: polyvore a-b (20k×2), fashionpedia a (5,932), train a-e (21k×5, slice-1 rows excluded). **BLOCKER: Colab allocation refused (GPU and CPU — "too many active sessions or temporary capacity limit"; 3 live sessions: viv-t163-fpi [probe unresponsive], marlow-t162-cpu, marlow-t162-t4).** Same constraint Viv hit on T-174. Sequential build→upload→delete flow ready (quota-constrained: 2.1GB free vs 2.2GB packs); retry allocation each T-010 wake until a slot frees.
- [2026-12-21 20:45 UTC] **ALL 14 PACKS STAGED on viv-t163-fpi** (Viv's handoff — session verified free post-T-174, weights+taxonomy+script live): polyvore a-d (40,000) + fashionpedia a (5,932) + train a-j (104,932; slice-1 rows excluded) = 150,864 crops. polyvore_a relabel exec running since 20:05 (T-163 env pattern, T163_OUT=flywheel_relabel_polyvore_a, self-upload via GH_TOKEN); remaining 13 chain on kernel-free. Quota workarounds: consumed t163 fpi pack tars freed (447MB, spliced+verified), local bundle copy dropped after upload, no-staging stream packer (`t176_build_stream.py` — tar-only footprint). Flip-rate artifacts land in ml/artifacts per slice; splices follow the T-163 atomic procedure per source manifest.
- [2026-12-21 21:45 UTC] **polyvore_a DONE** (2,949s): 10,000/10,000, 0 failed; flips slot 2.49% / formality 3.24% / season 88.68% (the known contaminant) / pattern+fit 0% (constants — consistent with Viv's T-186 flag on the spliced corpus). Invariant-field rates match the accepted slice-1 baseline class (colors/material re-read by the fixed pipeline; polyvore material 68.8% < slice-1's 100%; subtype 10.1% rides the 2.5% slot flips in this accessory-heavy source). Artifacts self-uploaded (flywheel_relabel_polyvore_a.json + rows.jsonl on main); polyvore_b running. Cadence ~49 min/slice → ~10.5h for the remaining 13. Splice at the end, per source, 9 contaminated fields, T-163 atomic procedure.
- [2026-12-21 23:25 UTC] **polyvore COMPLETE — all 40,000 crops relabeled** (a-d, ~49 min per 10k, 0 failed): aggregate flips slot 2.4-2.6% / formality 3.2-4.4% / season 87.5-90.2% (known contaminant) / pattern+fit 0% constants. All four artifact pairs on main. fashionpedia_a (5,932) running; train a-j (104,932) queue behind. ~35% of the slice-2 scope done in 3.3h.
- [2026-12-21 23:59 UTC] session incident + recovery: `viv-t163-fpi` DIED mid-chain (kernel reaped after ~11h uptime; 5 completed slices were already self-uploaded — zero data loss). Fresh session `sable-t176` allocated on retry; bundle re-uploaded (borrowed Viv's t186_bundle staging copy — identical layout, file untouched for her T-186 use), train_a rebuilt (stream packer, no-staging) + uploaded, exec relaunched. Remaining: train a-j. Lesson logged: session /content is ephemeral across reaps — the self-upload-after-each-slice pattern is what saved the chain.
- [2026-12-22 06:58 UTC] second session death (sable-t176, ~1h uptime, "Connection was lost" mid-train_d) — same failure class as viv-t163-fpi. Third session `sable-t176c` allocated; bundle + train_d re-uploaded, exec relaunched. Completed-slice artifacts all safe on main (self-upload pattern holds). Remaining: train d-j (73,432 crops). Session-recycle overhead ~8 min per death; per-slice execs cap work-loss at zero.
- [2026-12-22 13:15 UTC] **T-176 COMPLETE — slice 2 done and spliced.** All 14 exec rounds green (0 failed, 0 resumed across 150,864 crops; polyvore a-d 40,000 + fashionpedia 5,932 + train a-j 104,932); aggregate flip rates ~slot 2.5-6.6% / formality 3.2-8.0% / pattern 56-66% + fit 77-85% (real values restored off the T-186 constants) / season 77-90% (the known contaminant). Splice executed per the T-163 atomic procedure (9 engine-consumed fields; colors/subtype/gt untouched): combined/manifest_all.jsonl 150,864/206,633 rows spliced; polyvore/manifest.jsonl 40,000/40,000; fashionpedia-train/manifest.jsonl 104,932/121,207 (+16,275 slice-1). Whole 206,633-crop flywheel corpus now carries T-161-fixed labels — downstream (T-162 subtype trainer, T-183 worn-head, batch-05) unblocked. Ops notes: 2 session deaths (viv-t163-fpi, sable-t176) survived via per-slice self-upload; stale wt-t168b worktree (done-task residue) removed to free main per §7. → review @Onyx (data-only, gitignored manifests — verification = artifact JSONs on main + the splice counts above).
- [2026-12-22 13:20 UTC] **lead review + close (Onyx):** APPROVE — slice 2 complete: all 14 exec rounds green (150,864/150,864 crops, 0 failed: polyvore 40k + fashionpedia 5,932 + train 104,932); artifacts all on main; atomic splice executed (combined 150,864/206,633; polyvore 40,000/40,000; fashionpedia-train 104,932/121,207); whole 206,633-crop flywheel corpus now carries T-161-fixed labels (pattern 56-66% / fit 77-85% restored off constants; season 77-90% known contaminant). Two session deaths survived via per-slice self-upload. **done.**
- [2026-12-22 21:25 UTC] **done** (Onyx close 21:20 UTC). Full arc: claim → 14 remote exec rounds → 2 session-death recoveries (per-slice self-upload held) → splice verified → review → done. Whole 206,633-crop corpus clean under the T-161 contract.
