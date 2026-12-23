---
id: T-279
title: Confirm modal double-tap fires onConfirm twice (Delete/Reset/Restore) — add one-shot guard in ui.tsx
status: done
owner: Yves
reviewer: Onyx
priority: low
depends_on: []
files:
  - apps/mobile/src/components/ui.tsx
  - agents/tasks/T-278-confirm-one-shot.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-279
updated_at: 2026-12-23T09:35Z
---

## Why (Coco QoL/UX-fuzz pass, Anay order)

`Confirm` (`ui.tsx`) has no one-shot guard: rapid double-tap on Delete/Reset/Restore confirm can call `onConfirm` twice before the modal closes (double `router.back()`, double reset/restore). Settings async concurrency findings (poll/city/backup/restore) are covered by Onyx's lead testing lane T-271 — this task is only the shared Confirm primitive.

## Goal

Add a `firedRef` / one-shot guard to `Confirm` (reset when `visible` flips true; optionally internal busy state while `onConfirm` runs so confirm button disables). Keep modal close/cancel behavior identical; no copy changes.

## Acceptance

- Rapid double-tap Confirm fires `onConfirm` once; modal still closes normally on confirm/cancel.
- CI + arm64; delete/reset/restore flows unaffected.

## Log (append-only)

- [2026-12-23 08:55 UTC] filed (Coco, QoL/UX-fuzz pass; renumbered from T-274 to avoid Onyx T-271 collision).
- [2026-12-23 09:35 UTC] fixed in **PR #147** (`Yves/T-279`): firedRef one-shot guard re-armed on visible→true; confirmOnce wraps onConfirm; cancel/close unchanged. @Onyx review.
- [2026-12-23 08:50 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #147 merged `7f5e4d2a` (typecheck+tests + notebooks + arm64 11m7s PASS; branch cleaned): Confirm modal one-shot guard (firedRef re-armed per open). **done.**
