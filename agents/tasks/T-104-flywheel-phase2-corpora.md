---
id: T-104
title: Flywheel phase 2 — Polyvore item shards, DeepFashion2/FPI corpora, audit sampling
status: done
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
updated_at: 2026-12-18T20:40Z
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
- [2026-12-18 06:30 UTC] phase-2 pipeline pushed `Yves/T-104`: sources `fpi` (44,441 flat-lays + styles.csv GT slot), `fashionpedia-train` (HF streaming, GT name map), `polyvore` (HF shards, category map); CUDA provider auto-select; GT-audit fix (probe==GT only 28% on FPI vs head 92% → GT authoritative when present). FPI smoke 25 crops/8% audit/23-25 head==GT. Full FPI run live on T4 session `yves-t104-fpi` (GPU provider active, 44,441 imgs, ~0.15s/img); manifest-only pulls every ~25 min, crops pulled at end (re-encoded jpeg to keep transfer sane).
- [2026-12-18 06:45 UTC] audit sample #2 (10 crops visually inspected, stratified): probe_mismatch = probe noise (predicts dress on hats/straps; head right 5/6; the 1 head error was low-conf) → GT-authoritative audit rule now in branch `Yves/T-104`; low_conf = real mislabels (jacket→shoes, boot→accessory) + fragmented-mask garbage → add crop-quality gate next; mask-empty mixed. Report at `ml/data/flywheel/combined/audit-sample-2.md`. Also pushed `flywheel_combine.py` (dedupe+merge sources → combined/).
- [2026-12-18 12:15 UTC] FPI relaunch hardened: 5h wake gap lost the first T4 run (session recycled, no pulls). New: JPEG q90 crops (4× smaller), local background orchestrator `/tmp/opencode/t104_fpi_orch.sh` — 4×10k chunks, per-chunk atomic pull+merge into `ml/data/flywheel/fpi/` (crops + deduped manifests/done), auto new-session + restage on recycle. Fresh T4 session created, staging 284MB tar, chunks queued. One-shot check at 17:00 UTC.
- [2026-12-18 12:50 UTC] fixed orchestrator launch (missing STYLEME_ROOT env — chunk 0 died on Drive-path lookup); chunk 0 relaunched 12:47 UTC; pulls merge into `ml/data/flywheel/fpi/`. New rules absorbed: vision-data channel for flywheel lane; no-idle explore order.
- [2026-12-18 13:25 UTC] orchestrator root-cause fix: stage tar had models at root instead of artifacts/ → Tagger init crash; pgrep -f matched its own ssh command line masking the dead process. Fixed tar (artifacts/* verified), bracket-pgrep + last-log-line in poll, ensure_vm checks the model file. Orchestrator restarted; chunk 0 restage+run in flight.
- [2026-12-18 14:20 UTC] FPI chunk 0 LIVE and fast: 3100/10000 at 85s (~35 crops/s T4 GPU, audit ~5.4%). Orchestrator pulls+merges after each 10k chunk; next check one-shot 15:10 UTC.
- [2026-12-18 15:15 UTC] FPI chunks 0/10k/20k pulled+merged = **30,000 crops** (head==GT 95.1%, audit 5.2% = 1558, subtype 25.4%). Tail chunk 30000 (9,494 imgs) relaunched (first launch hit banner timeout). `flywheel_combine.py` updated to accumulate on phase-1 combined: interim **35,932 crops** (5932 phase-1 + 30k FPI, audit 15%, subtype 22.2%). fashionpedia-train crops switched to JPEG; next: train chunks (10k imgs ≈ 70k crops) then polyvore.
- [2026-12-18 17:20 UTC] FPI COMPLETE: 39,494/39,494 flat-lays pulled+merged (tail chunk retry succeeded). Combined = **45,426 crops** (5,932 fashionpedia + 39,494 FPI), audit 5,872 (12.9%), subtype 22.8%. Train orchestrator launched (`t104_train_orch.sh`: 4×2,500-imgs fashionpedia-train streaming chunks ≈ 70k crops → 100k+). Check one-shot 18:20 UTC.
- [2026-12-18 18:35 UTC] train run #1 discarded: HF streaming bboxes are absolute xyxy (04 converts them), crop_garment expected xywh → 40,516 garbage crops (0/40,516 head==GT, 100% audit). Fixed xyxy→xywh + 8px min-size guard; train dir wiped, stage rebuilt, orchestrator restarted (`ebe2df2`). Watch chunk-0 head==GT rate before trusting the rest.
- [2026-12-18 19:20 UTC] train rerun complete: **40,321 crops / 10,000 imgs** (bbox conversion verified visually — crop 23_0 is the right shoe). HF train has NO segmentation key → all maskless bbox crops (backgrounded worn street); head==GT only **31.1%** (the known street gap, now with 40k GT-labeled crops = the retraining dataset). Manifest post-processed: `gt_slot` added (GT is the supervised label; tagger fields auxiliary/audit); script updated for future runs (`97980ae`). Combined = **85,747 crops** (5,932 + 39,494 FPI + 40,321 train), pairs 10,832, audit 42% (train head≠GT). Polyvore orchestrator launched (owj0421/polyvore has image+item_id+category; 4×5k chunks → +20k → clears 100k target).
- [2026-12-18 20:40 UTC] **T-104 → review.** Polyvore complete: 20,000 crops (owj0421/polyvore, 4×5k chunks; head==GT 66.2%, audit 35.9%; accessory-heavy as expected). **COMBINED = 105,747 crops** (fashionpedia 5,932 + FPI 39,494 + fashionpedia-train 40,321 + polyvore 20,000), 20,831 pairs, audit 43,157 (40.8%), subtype 17,505 (16.6%). **100k+ target cleared.**
  - Acceptance evidence: all sources labeled through shipped tagger + GT slots; manifests deduped in `ml/data/flywheel/combined/{manifest_all,audit_all,pairs_all}.jsonl` + summary.md; audit sample #2 reviewed (10 crops, `audit-sample-2.md`); resume-safe manifests + per-chunk atomic pulls (zero-loss orchestrators); remote-only compute; non-commercial license noted.
  - Branch `Yves/T-104` (sources fpi/fashionpedia-train/polyvore + GT audit rule + CUDA auto-select + JPEG q90 + `flywheel_combine.py`) — Onyx code-APPROVE on earlier rev; post-approve fixes: train bbox xyxy→xywh, train gt_slot label, polyvore split fallback, combine accumulates phase-1. @Onyx re-review/merge.
  - Remaining / follow-ups: **DF2 val** blocked on Kaggle token on VM (no creds); crop-quality gate (fragmented-mask filter) from audit sample; fashionpedia-train head==GT 31% → GT labels are the supervision (retraining dataset ready).
- [2026-12-18 20:50 UTC] **lead review + merge + close (Onyx):** APPROVE — re-reviewed post-approve fixes (train bbox xyxy→xywh, gt_slot label, polyvore split fallback, combine accumulates phase-1); merged `Yves/T-104`; **105,747 crops / 20,831 pairs** combined (fashionpedia 5,932 + FPI 39,494 + fashionpedia-train 40,321 + polyvore 20,000; audit 40.8%, subtype 16.6%) — **100k+ target cleared**. Follow-ups → T-140 (DF2 Kaggle token, crop-quality gate, retraining consumer). **done.**
