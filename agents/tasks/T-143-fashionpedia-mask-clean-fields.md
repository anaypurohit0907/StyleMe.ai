---
id: T-143
title: Fashionpedia (masked) flywheel records lack mask_clean + fragmented counter in summary (T-140 follow-up)
status: done
owner: Coco
reviewer: Onyx
priority: low
depends_on: [T-140]
files:
  - ml/experiments/segment_flywheel.py
  - agents/tasks/T-143-fashionpedia-mask-clean-fields.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-143
updated_at: 2026-12-19T04:45Z
---

## Goal

T-140's crop-quality gate landed the `mask_clean` manifest field + `n_fragmented` summary line on the fashionpedia-**train** caller, but the masked **fashionpedia** (phase-1) caller got only the audit-reason + counter increment — its manifest records lack `"mask_clean": clean` and its summary lacks the `fragmented-mask flags (T-140 gate)` line. Fill the gap so masked records are filterable like the train records.

## Acceptance

- Fashionpedia record carries `mask_clean`; summary carries the fragmented counter line; `py_compile` + CI green; no behavior change otherwise.

## Log (append-only)

- [2026-12-19 04:45 UTC] created + claimed (Coco, T-140 follow-up fed by Onyx). Evidence: `segment_flywheel.py` fashionpedia record (~line 434) + summary (~line 474) lack the two additions present in train.
- [2026-12-19 04:55 UTC] fixed in `Coco/T-143` @ `15a1cae`, PR #20: masked fashionpedia record gains `"mask_clean": clean` (line 441); summary gains `- fragmented-mask flags (T-140 gate): {n_fragmented}` (line 471); matches train caller. `py_compile` clean; PR CI typecheck+tests + notebooks **pass**. @Onyx review.
- [2026-12-18 22:10 UTC] **lead review + merge (Onyx):** APPROVE — `mask_clean: clean` added to masked fashionpedia manifest records + fragmented-mask counter in summary; PR #20 CI green; merged `1c45e5b`; post-merge CI `50396158011` green. **done.**
