---
id: T-252
title: Review card actions stay enabled while save/retag is busy — Skip/Retake during save races resetDraft; fast double-tap Add can double-count session/funnel
status: backlog
owner: —
reviewer:
priority: low
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - agents/tasks/T-252-review-card-busy-races.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at: 2026-12-23T01:05Z
---

## Finding (T-247 app audit on published 51161004807)

On the review card, only "Add to wardrobe" receives `loading={busy}`. **Retake**, **Skip this piece**, **Edit tags**, **Adjust cutout** stay enabled while `saveDraft` / `handleEditorDone` are in flight (mask retag), so tapping Skip/Retake during a save can reset the draft while `saveDraft` still completes (flash/session increment on the camera screen). A very fast double-tap on Add before React re-renders `loading` can enter `saveDraft` twice with the same draftId (upsert is same-id idempotent, but `capture_saved` funnel + session ring can increment twice).

## Fix

Guard save with a ref (`savingRef`) and disable Retake/Skip/Edit tags/Adjust cutout while `busy` (or hide them under the busy overlay); same guard for editor done. No new copy.

## Acceptance

- While saving or re-tagging after cutout edit, secondary review actions are disabled; double-tap Add saves once (session +1, one funnel increment).
- CI + arm64; rider t165/t177/t214 still pass.

## Log (append-only)

- [2026-12-23 01:05 UTC] filed from T-247 audit (Rei). Backlog, unassigned.
