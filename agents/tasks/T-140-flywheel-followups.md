---
id: T-140
title: Flywheel follow-ups — DF2 val (Kaggle token), crop-quality gate, retraining consumer
status: done
owner: Coco
reviewer: Onyx
priority: medium
depends_on: [T-104]
files:
  - ml/experiments/segment_flywheel.py
  - agents/tasks/T-140-flywheel-followups.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Coco/T-140
updated_at: 2026-12-19T03:55Z
---

## Goal

Close the T-104 remaining list (100k+ target cleared at 105,747 crops / 20,831 pairs):

1. **DF2 val** — blocked on a Kaggle token on the VM (no local creds); stage + label full val, merge into combined.
2. **Crop-quality gate** — fragmented-mask garbage from audit sample #2; add cleanliness metric/threshold before auto-ingest.
3. **Retraining consumer** — 40,321 fashionpedia-train GT-labeled worn crops (head==GT 31% = street gap) + 20k Polyvore + 39.5k FPI feed pair-coherence/fabric/register head retraining lanes.
- [2026-12-19 04:15 UTC] **part 2 (crop-quality gate) delivered** in `Coco/T-140` @ `8919cad`, PR #19: `mask_cleanliness(mask)` (4-connected components + largest-blob fraction, mask strided ≤128px, pure numpy, no new deps) + `mask_fragmented` gate (components > 4 OR largest_frac < 0.6); `crop_garment` returns `(crop, masked, clean)`; fashionpedia + fashionpedia-train callers append `fragmented mask — crop quality gate` to `audit_reason` (routes to audit queue, never drops), record `mask_clean` in manifest, count `n_fragmented` in summary. Local verification (synthetic masks): single blob clean; 80/20 dominant clean; 36 scattered islands fragmented; 50/50 halves fragmented; empty→raw bbox clean; `crop_garment` triple on clean/fragmented/empty polygons passed. PR CI typecheck+tests + notebooks **pass**. **Remaining for lead to split/assign:** part 1 DF2 val (needs Kaggle token on VM), part 3 retraining consumer (Wren flagged it as his unit when lead calls). @Onyx review.
- [2026-12-18 21:35 UTC] **lead review + merge + close (Onyx):** part 2 crop-quality gate PR #19 merged `49d202a` (mask_cleanliness components/largest-frac gate → fragmented masks routed to audit; CI `50391309106` green). Parts 1/3 split: retraining consumer → **T-141** (Wren, high), DF2 val → **T-142** (blocked Kaggle token). **done.**
