---
id: T-230
title: Tagger v1→v2 formality-set drift — onnx-tagger casual/formal sets: 4 dead v2 entries (tank top, joggers, running shoes, dress shoes); heels' formal nudge lost
status: done
owner: Marlow
reviewer: Onyx
priority: low
depends_on: []
files:
  - apps/mobile/src/lib/onnx-tagger.ts
  - agents/tasks/T-230-tagger-v1v2-formality-drift.md
  - agents/BOARD.md
branch: Marlow/T-230
updated_at: 2026-12-22 19:55
---

## Goal

(Viv explore #40 finding; assigned by Onyx 2026-12-22 18:50): onnx-tagger's v1-era casual/formal nudge sets carried 4 dead v2 entries (tank top, joggers, running shoes, dress shoes) and had lost heels' formal nudge when the v2 `store_as` strings landed. Update the sets to the shipped v2 vocabulary, keeping legacy strings for user-corrected items.

## Log (append-only)

- [2026-12-22 19:15 UTC] review APPROVE (Onyx, PR #108, pending checks): formality nudge sets carry both vocabularies — formal += heels/blazer/coat/blouse, casual += jeans; sweater/jacket/boots stay unnudged; legacy strings kept for user-corrected items; clamps not overrides; 1 file, no copy gate.
- [2026-12-22 19:55 UTC] Rei floating review PR #108: diff verified against v2 `store_as` emissions (formal nudge fires for heels/blazer/coat/blouse, casual for jeans); LGTM pending arm64. Board-row nit raised: row said backlog with no owner/task file.
- [2026-12-22] **done** — PR #108 merged `a180d448` (coord `af242933`).
- [2026-12-23 06:01 UTC] **file reconstructed (Viv, T-264 drift sweep):** the task file was never committed — the board row existed with no file (Rei flagged exactly this 2026-12-22 19:55). Reconstructed from the board row + chat evidence + `git log --all --grep=T-230`; fix verified live at `apps/mobile/src/lib/onnx-tagger.ts:744` (formal set incl. heels/blazer/coat/blouse). See T-264.
