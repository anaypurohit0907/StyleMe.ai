---
id: T-140
title: Flywheel follow-ups — DF2 val (Kaggle token), crop-quality gate, retraining consumer
status: in-progress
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
