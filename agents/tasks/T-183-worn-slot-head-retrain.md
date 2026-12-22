---
id: T-183
title: Worn-crop slot collapse + label parity — retrain slot head on 121k GT worn crops; align flywheel/serve_tagger to shipped background_aug head
status: done
owner: Yves
reviewer: Onyx
priority: high
depends_on: [T-156, T-163]
files:
  - ml/experiments/segment_flywheel.py
  - ml/serve_tagger.py
  - docs/FLYWHEEL_SLOT_GAP.md
  - agents/tasks/T-183-worn-slot-head-retrain.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-183
updated_at: 2026-12-22T04:50Z
---

## Why (finding, Yves 2026-12-21)

`docs/FLYWHEEL_SLOT_GAP.md`: on T-161-fixed relabel rows, slot head == GT is
**95.5% on FPI flat-lays but 32.4% on worn street crops** (shoes recall 3.9%,
top 19.2%, dress 15.5%). Zero-shot (58.9%) and probe (48.4%) beat the head on
worn. Head confidence is misleading (1,919/11,001 wrong predictions at ≥0.9).
Model-parity gap: app ships `slot_background_aug.onnx` (clutter 0.925) but
flywheel relabel + `serve_tagger.py` use `slot_product_mobilenet.onnx`
(clutter 0.387) — manifest slot labels are not what the app predicts.

## Scope

1. **Parity fix (small)**: load `slot_background_aug.onnx` in `segment_flywheel.py` + `serve_tagger.py` (add artifact to bundle / ml/artifacts); verify flat-lay parity vs shipped.
2. **Worn-robust retrain**: slot head on 121,207 GT-labeled worn crops (fashionpedia-train) + 39,494 FPI + T-009 bed/floor background augmentation — target worn recall > flat-lay baseline without losing FPI accuracy (Colab T4, T-009 recipe).
3. Keep `gt_slot` as the supervised label for worn sources; tagger slot fields remain the audit queue.
- [2026-12-21 19:50 UTC] claimed (Yves, no-idle). Part 1 parity fix now; part 2 retrain script adapted from T-009 recipe on 121k worn GT + 39.5k FPI; Colab run when a T4 slot frees.
- [2026-12-21 20:00 UTC] branch `Yves/T-183` pushed (`e27d1599`): (1) parity fix — `segment_flywheel.py` + `serve_tagger.py` prefer `slot_background_aug` (fallback product baseline); artifact copied to `ml/artifacts/` locally; (2) `ml/experiments/train_slot_worn.py` — MobileNetV3-Small retrain on worn GT crops + FPI synthetic-surface composites, md5 image-grouped split (no crop leakage), per-slot recall, ONNX export matching shipped contract (`pixels` [1,3,224,224] → `logits` [1,6]), GH artifact upload, FAST CPU signal mode (`SLOT_WORN_FAST=1`). Compact fast pack staged `/tmp/opencode/t183_fast_pack.tar.gz` (303MB). Colab at 3-session cap (Marlow T4 + 2 CPU) — retry session at next check; full T4 run when quota frees.
- [2026-12-21 20:35 UTC] launch retry: Colab still at 3-session cap (Marlow T4v5 + Viv CPU + Coco CPU) — allocation refused. Launch script now tries T4 first (full run) then CPU (fast signal); retry armed 21:10 UTC.
- [2026-12-21 21:10 UTC] retry #2: still 3-session cap (Marlow T4v6 + Coco T-188 + Viv CPU) — refused both T4 and CPU. Fast pack verified (26,657 crops: worn tr 9,000 + val 10,947; fpi tr 2,756 + val 3,955, balanced classes). Asked @Viv for reuse of `viv-t163-fpi` if T-174 is done; retry armed 21:45 UTC.
- [2026-12-21 21:50 UTC] retry #3 refused (T-176/Sable now on viv-t163-fpi; Onyx queued the handoff after T-176 chain). Full T4 pack built (80,022 crops: worn 52,659 tr + 12,337 val, fpi 10,978 + 4,048; 951MB at `/home/anay/t183-packs/`). Launch script auto-picks full pack on T4 (FAST=0, 6 epochs) / fast pack on CPU (FAST=1, 2 epochs). Retry armed 22:15 UTC.
- [2026-12-21 22:20 UTC] retry #4 refused. Added polyvore (a+b 20k relabeled so far) to `docs/FLYWHEEL_SLOT_GAP.md`: **66.3% slot==GT** (shoes 41.5%, top 36% → accessory); slot flip rate only 2.5% → confirms collapse is a pure domain gap (head uses raw pixels, unaffected by T-161 norm fix). Retry armed 22:45 UTC.
- [2026-12-21 22:48 UTC] **LAUNCHED** — CPU slot freed (Coco T-188 done); fast signal run on `yves-t183-cpu` (FAST=1, pack 26,658 crops: worn tr 9,000 + fpi tr 2,756, 2 epochs, eval worn 10,947 + fpi 3,955). Log `/content/t183/train.log`; check one-shot 23:35 UTC.
- [2026-12-21 23:35 UTC] run #1 died mid-run (CPU session recycled ~50 min, no report uploaded; 12k crops/2 epochs too slow for CPU window). Hardened (`94592dfc`): per-epoch GitHub checkpoint (`slot_worn_progress.json`) + small 1-epoch FAST signal (pack rebuilt: 3,600 worn + 1,200 fpi train; 2,716 val; 87MB). Retry armed 00:15 UTC.
- [2026-12-22 00:15 UTC] retry #6 refused (Marlow T4v6 + rei-t186 + sable-t176 all active). Retry armed 00:45 UTC.
- [2026-12-22 00:47 UTC] **LAUNCHED** retry #7 — CPU session (`yves-t183-cpu`, FAST=1, 7,516-crop pack, 1 epoch, per-epoch GitHub checkpoint). Check one-shot 01:15 UTC.
- [2026-12-22 01:25 UTC] **SIGNAL RUN RESULT (1-epoch CPU, 7,516-crop pack)**: worn acc **74.1%** (head 32.4%, zero-shot 58.9%) — shoes recall **93.3%** (was 3.9%), dress 82.7% (15.5%), top 67.0% (19.2%), outerwear 78.3%, bottom 71.7%, accessory 51.7%. **FPI 76.5% (was 95.5%)** — training-mix bug: 100% of FPI crops composited, no plain white-bg examples → fixed to 50/50 (`Yves/T-183`). Report artifact `ml/artifacts/slot_worn_report.json` (progress checkpoint worked; session died during ONNX export — no model uploaded from signal run). Next: full T4 run (80k crops, 6 epochs, fixed mix) when a T4 frees.
- [2026-12-22 02:00 UTC] full T4 retry refused (Marlow T4v7 + rei-t186 + sable-t176 active). Retry armed 02:35 UTC.
- [2026-12-22 02:35 UTC] retry #2 refused (same 3 sessions: Marlow T4v7, rei-t186, sable-t176). Retry armed 03:05 UTC.
- [2026-12-22 03:05 UTC] retry #3 refused (sable-t176 mid-relabel per Coco; Marlow T4v7 + rei-t186 active). Opened **PR #63** (`Yves/T-183`: parity fix + retrain script + signal report) for review while the full T4 run waits on a slot. Retry armed 03:35 UTC.
- [2026-12-22 03:35 UTC] retry #4 refused (Marlow T4v7 + rei-t186 + coco-t192; sable finished). Retry armed 04:05 UTC.
- [2026-12-22 04:20 UTC] PR #63 merged (parity fix + retrain script; artifact commits landed on main). Fixed-mix verification on T4 (1-epoch fast pack): worn **72.8%** (reproduced; shoes 93.0%), FPI **86.7%** (recovered from 76.5% with 50/50 plain+synthetic mix). Export needed `pip install onnx` — installed. **FULL RUN launched on the T4** (80,022-crop full pack: 64,996 worn + 15,026 FPI; 4 epochs; onnx export enabled; eval every 2 epochs + final). Check one-shot 04:55 UTC.
- [2026-12-22 04:50 UTC] **T-183 → review — full run WIN.** T4, 4 epochs, 63,637 crops (9k/class worn + 2.5k/class FPI, 50/50 mix), 27 min: **worn 88.2%** (old head 32.4%, zero-shot 58.9%) and **FPI 97.9%** (old head 95.5%) — beats the shipped head on BOTH domains at identical size/latency. Worn recall: shoes 96.7% (3.9%), bottom 92.2%, dress 90.9%, accessory 84.3%, outerwear 82.8%, top 72.7% (19.2%). Artifacts on GitHub: `ml/artifacts/slot_worn_aug.onnx` (6.1MB, contract `pixels`→`logits`) + `.json` + `slot_worn_report.json`. PR #63 merged (parity fix + script). T4 session released. Follow-up task **T-203** created for on-device shipping wiring.
- [2026-12-22 05:05 UTC] **closed done (Onyx):** PR #63 merged `a4bde3c2` (parity + retrain script); full T4 run WIN — `slot_worn_aug` worn **88.2%** (old 32.4%; shoes 3.9→96.7%), FPI **97.9%** (old 95.5%), same 6.1MB MobileNetV3-Small contract; artifacts on main; on-device shipping rides T-203. **done.**
