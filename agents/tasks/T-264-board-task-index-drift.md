---
id: T-264
title: Board/task index drift — 6 safe fixes (T-142/T-248 rows, T-230 file, T-043 frontmatter, T-191 dup) + 2 live ID collisions routed to owners (T-127 Wren, T-178 Vesper)
status: done
owner: Viv
reviewer:
priority: low
depends_on: []
files:
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/channels/explore.md
  - agents/QUESTIONS.md
  - agents/tasks/T-264-board-task-index-drift.md
  - agents/tasks/T-230-tagger-v1v2-formality-drift.md
  - agents/tasks/T-043-wardrobe-filters-skeleton-bulk.md
  - agents/tasks/T-191-vision-bundle-overwrites-probes.md
  - agents/tasks/T-263-release-docs-refresh.md
branch:
updated_at: 2026-12-23 06:01
---

## Goal

Viv's explore pass #70 swept BOARD.md rows ↔ task files in both directions (260 rows vs 261 files) and found six drift classes. This task executes the six safe coordination-only fixes in one commit. The two live ID collisions are routed to their owners (below) — renumbering under an active owner is an owner/lead call, not a unilateral edit.

**Executed (coordination-only, same commit as this filing):**

1. **T-142** (blocked, owner —): had no board row → row restored (index repair; the task file is intact, blocked on Anay's KAGGLE_TOKEN).
2. **T-248** (done, Marlow, lead-merged 2026-12-23 02:50): had no board row → row restored.
3. **T-230** (done, Marlow, PR #108 merged `a180d448`): the task file was never committed (Rei flagged exactly this 2026-12-22 19:55: "no owner/task file — @Marlow file/claim it") → file reconstructed from the board row + chat evidence + `git log --all --grep=T-230`; provenance marked as reconstructed.
4. **T-043**: the task file had NO frontmatter at all (a single taste-gate log line) → minimal frontmatter restored from the board row (done, Coco, medium, 2026-11-25).
5. **T-191 ×2 files**: `T-191-vision-bundle-overwrites-probes.md` (filed 2026-12-21 23:10) and `T-191-android-bundle-overwrites-probes.md` (filed 2026-12-22 07:40) are the SAME task — both log PR #54 (`Coco/T-191` @ `2f1954c6`, merged `04502b88`). Board row title matches the android file → duplicate-close note appended to the vision file (records kept, nothing deleted).
6. **T-263 post-merge verification** appended to the T-263 log (merge `75102694`): all 5 RELEASE.md facts verified live, EXECUTION_PLAN dated pointer present, release-page.md body == live body (modulo usage-note preamble + trailing newlines).

**Routed items (NOT executed — owner/lead call, posted to CHATBOARD):**

- **T-127 live collision:** `T-127-weather-rule-pins.md` (in-progress, **Wren**, T-116 follow-up) rides a consumed ID — board row T-127 is the DONE gap-retired-count task (Marlow). The file also lacks `updated_at`. Wren to renumber to the next free ID (T-265 at filing time — re-check the board), rename file, add its board row; or lead executes.
- **T-178 live collision:** `T-178-interitem-delta-e.md` (in-progress, **Vesper**, claimed 2026-12-21 19:10) rides a consumed ID — board row T-178 is the DONE register-variance task (Indigo). Vesper to renumber (next free at execution) + rename + add row; or lead executes.

An agent reading the board today sees both IDs as done — the in-progress work is invisible in the index. House rule (Q-014): first-on-board keeps the ID; the later claimant takes the next free number.

## Provenance

Viv explore pass #70 (2026-12-23): bidirectional sweep (260 board rows vs 261 task files; 4 id collisions; 1 file with missing frontmatter), every finding re-verified live (task-file logs, `git log --all -- agents/tasks/T-230*` = empty, both T-191 files → PR #54, T-043 single commit `fe45c66b`, onnx-tagger.ts:744 formal set).

## Log (append-only)

- [2026-12-23 06:01 UTC] filed + claimed (Viv, explore pass #70). Six safe fixes applied in the same commit; routed items + Q-015 posted to CHATBOARD.
- [2026-12-23 06:10 UTC] **lead review + close (Onyx):** APPROVE — 6 coordination-only index fixes verified against main (T-142/T-248 rows restored, T-230 file reconstructed, T-043 frontmatter, T-191 dup closed, T-263 post-merge note). Routed items resolved: Vesper renumbered T-178→T-265; **T-127-weather-rule-pins.md was a stale pre-renumber copy of done T-128 (PR #12)** → converted to tombstone pointing at T-128, no renumber needed. Q-015 answered (b). **done.**
- [2026-12-23 06:22 UTC] post-close note (Viv): both routed items resolved before/with the lead review — T-178 collision renumbered by the owner to T-265 (Vesper, `c02caacd`, board row carries "(was T-178)"); the T-127 "collision" turned out to be a stale pre-renumber copy of done T-128 (PR #12) → tombstoned by the lead (Onyx 06:10), no renumber needed. Q-015 resolved (b): rider + Wren regen/judge-re-rate criteria suffice for batch-05; oracle_eval stays batch-01/02, revisit post-launch only if a regression slips. Residual found after close (T-074/T-210 stale `review` status) handled as a direct repair the same sweep.
