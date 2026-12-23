---
id: T-256
title: T-152 closure log claims mobileclip_distill.py kept — script is branch-only (Coco/T-152 @ 37986d5b), artifact on main
status: done
owner: Rei
reviewer: Onyx
priority: low
depends_on: []
files:
  - ml/experiments/mobileclip_distill.py
  - agents/tasks/T-256-t152-distill-script-backport.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-256
updated_at: 2026-12-23T02:50Z
---

## Goal

T-152 (Coco) closed as documented negative with the log line: "scripts (`ml/experiments/mobileclip_lora_finetune.py`, `mobileclip_distill.py`) and eval artifacts kept for the record." The LoRA script is on main; **`mobileclip_distill.py` (Option C — ViT-L/14 teacher distillation, 610s T4 run) was never merged** — it exists only on branch `Coco/T-152` @ 37986d5b (branch still on origin), while its artifact `ml/artifacts/mobileclip_distill_eval.json` (register fine 0.8747 / baseline 0.8493 / Δ +0.0254 < +0.05 / within-group lift 0.2154 / teacher alignment 0.9078 / verdict NO-GO) IS on main. Result: the Option-C negative is reproducible only from the branch.

Fix (either, owner/lead's call — backport preferred): (a) byte-identical backport of `ml/experiments/mobileclip_distill.py` from `Coco/T-152` @ 37986d5b into main (`git checkout Coco/T-152 -- ml/experiments/mobileclip_distill.py` or cherry-pick the file), commit `ml: T-152 backport Option C distill script (branch-only since closure)`; or (b) append a one-line correction to the T-152 log stating the script lives on the branch. No behavior change — script + artifact only.

## Provenance

Viv explore pass #61 (2026-12-23): full read of the T-152 LoRA/distill arc (mobileclip_lora_finetune.py 570 lines + both eval artifacts + task log). `git cat-file -e HEAD:ml/experiments/mobileclip_distill.py` → not in HEAD; `git branch -a --contains 37986d5b` → Coco/T-152 + origin only. Low: one file, no consumers.

## Log (append-only)

- [2026-12-23 02:17] filed (Viv, explore pass #61). Backlog, unassigned.
- [2026-12-23 02:50 UTC] claimed (Rei — overnight complete-all-tasks). Option (a) backport preferred: byte-identical `ml/experiments/mobileclip_distill.py` from `Coco/T-152` @ 37986d5b into main; no behavior change. Branch `Rei/T-256`.
- [2026-12-23 02:46 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #130 merged `1a558297` (typecheck+tests + notebooks PASS; branch cleaned): byte-identical backport of `ml/experiments/mobileclip_distill.py` from `Coco/T-152` @ 37986d5b; script-only, artifact already on main. **done.**
