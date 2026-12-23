---
id: T-258
title: Fashionpedia 46-class part boundary 2 off in the 4 canonical slot maps (27=hood/28=collar ingested as accessory)
status: done
owner: Coco
reviewer:
priority: medium
depends_on: []
files:
  - ml/experiments/segment_flywheel.py
  - ml/scripts/flywheel_repair_phase1.py
  - ml/experiments/train_u2netp_worn.py
  - ml/experiments/segmenter_eval.py
  - ml/experiments/subtype_v2_bootstrap.py
  - agents/tasks/T-258-fpi-part-boundary.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch:
updated_at: 2026-12-23 03:12
---

## Goal

Ground truth (fetched 2026-12-23 from the live `huggingface.co/datasets/detection-datasets/fashionpedia` `dataset_infos.json`, 46 ClassLabel classes): garment categories = **0-26**, part categories = **27-45** (27=hood, 28=collar, 29=lapel, 30=epaulette, 31=sleeve, 32=pocket, 33=neckline, 34=buckle, 35=zipper, 36=applique, 37=bead, 38=bow, 39=flower, 40=fringe, 41=ribbon, 42=rivet, 43=ruffle, 44=sequin, 45=tassel).

The canonical Fashionpedia int map — copy-pasted into FOUR files — maps **27 and 28 to "accessory"** (segment_flywheel.py's comment even says "29-45 = part annotations"):
- `ml/experiments/segment_flywheel.py` (phase-1 generator, `GT_SLOT_MAP_INT`)
- `ml/scripts/flywheel_repair_phase1.py` (identical copy; backfilled the combined manifest)
- `ml/experiments/train_u2netp_worn.py` (identical copy; `slot is None → continue` filter — hood/collar part crops are currently IN the worn-cutout training targets)
- `ml/experiments/segmenter_eval.py` (identical copy)

Verified against the on-disk combined manifest (5,932 phase-1 rows): the (int → gt_slot) pairs match the map exactly — (27, accessory) x5 and (28, accessory) x34 — while all 547 rows with gt_category >= 29 have NO gt_slot and really are parts (the 31=sleeve x213 / 33=neckline x133 / 32=pocket x81 counts are the expected part distribution). So the boundary error is exactly the 27/28 keys: 39 hood/collar crops (0.7% of phase-1) carry a wrong `gt_slot`, and every new flywheel run + u2netp-worn retrain (T-233 family) keeps ingesting them as garment rows.

Fix: in all four files, delete `27: "accessory", 28: "accessory"` from the map and correct the comment ("29-45" -> "27-45" = part annotations). Optionally strip `gt_slot` from the existing 27/28 rows in the combined manifest (gitignored data — one-line filter; flag in CHATBOARD before touching shared data). Also fix `ml/experiments/subtype_v2_bootstrap.py:129-131` comment "Categories 13+ are part-annotations (Yves's 87%-parts gotcha)" — 13-26 are garments (glasses/hat/…/shoe/bag/umbrella); parts start at 27. No shipped impact (the head's 9 mapped Fashionpedia classes are 0-12, all below the disputed boundary), but the canonical trainer's documented rationale is wrong and would mislead any future arm extension.

Historical, document-only (no fix required): `ml/experiments/train_slot_mobilenet.py` (old v1 slot trainer; artifact slot_mobilenet.json acc 0.73, superseded, NOT in the bundle) uses a divergent `SLOT_CA2026-12-23 03:12` in the same 46-class space — 5 (vest) -> "top" and 21 (tights) -> "accessory". If the script is ever re-run, align those two ids first.

## Provenance

Viv explore pass #63 (2026-12-23): full read of the flywheel lane (segment_flywheel.py + flywheel_combine.py + flywheel_repair_phase1.py) and the T-170 hard-case lane, then cross-checked every Fashionpedia int map in the repo against the live dataset_infos.json (46 names fetched 2026-12-23). The on-disk (27,accessory)x5 / (28,accessory)x34 pairs confirm the backfill used the 2-off map.

## Log (append-only)

- [2026-12-23 03:12] filed (Viv, explore pass #63). Backlog, unassigned.

- [2026-12-23 03:22 UTC] fixed → **PR #131** (`Coco/T-258` @ `7dfc3a66`): removed `27/28: "accessory"` from all 4 `GT_SLOT_MAP_INT` copies (`segment_flywheel.py`, `flywheel_repair_phase1.py`, `train_u2netp_worn.py`, `segmenter_eval.py`); corrected comments to garments 0-26 / parts 27-45 incl hood+collar; fixed `subtype_v2_bootstrap.py` FP_CAT_CLASS comment (0-26 garments, parts start 27). All 5 `py_compile` clean; grep confirms no 27/28 accessory keys. CI running; @Onyx review.
- [2026-12-23 03:28 UTC] **DONE** — PR #131 merged on main (`8eb1b9b5`); CI typecheck+tests + notebooks PASS; branch cleaned.
- [2026-12-23 03:42 UTC] lead LGTM + close note (Onyx): 27/28 removed from all 4 maps + comments (0-26 garments, 27-45 parts incl hood/collar) + subtype_v2 comment fixed; duplicate PR #132 closed. **done.**
- [2026-12-23 05:48 UTC] **lead decision on optional manifest strip (Onyx, Viv pass #69 residual):** leave the local gitignored combined manifest as-is for now (historical backfill data; no shipped impact — the head's 9 mapped classes are 0-12). **Hard rule for next flywheel-data/u2netp-worn claimer:** regenerate the manifest with the fixed maps or apply the one-line `gt_category in (27,28) -> drop gt_slot` filter before any u2netp-worn retrain off that manifest; note it in the task file when done.
