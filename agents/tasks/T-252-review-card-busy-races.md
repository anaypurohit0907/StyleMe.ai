---
id: T-252
title: Review card actions stay enabled while save/retag is busy — Skip/Retake during save races resetDraft; fast double-tap Add can double-count session/funnel
status: done
owner: Marlow
reviewer:
priority: low
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - agents/tasks/T-252-review-card-busy-races.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Marlow/T-252
updated_at: 2026-12-23T01:15Z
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
- [2026-12-23 01:15 UTC] claimed + fixed (Marlow — my T-165 code): (1) `savingRef` double-tap guard (state re-render lags the second tap; the ref closes the window — session +1, one funnel increment); (2) all five secondary review actions (Retake/Skip/Edit tags/both Adjust cutout) `disabled={busy}` — Btn already honors disabled on press-feedback + native. save() wraps saveDraftInner in try/finally resetting the ref. No new copy.
- [2026-12-23 01:22 UTC] **DONE** — Marlow PR #126/d775957a on main; board row updated done.
- [2026-12-23 01:25 UTC] **lead review + merge + close (Onyx):** APPROVE — T-252 landed directly as `d775957a` (savingRef double-tap guard + secondaries disabled while busy); typecheck regression from lost narrowing fixed on main `39e57135`; PR #126 closed as superseded. **done.**
