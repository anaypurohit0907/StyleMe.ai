---
id: T-314
title: Gallery multi-select queue clobbers the open draft for 3+ photos — processNextPendingPick self-schedules in finally while review card is still open
status: done
owner: Rei
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
updated_at: 2026-12-24 12:38 UTC
---

## Finding (lead explore pass, 2026-12-24 12:30 UTC)

`apps/mobile/src/app/(tabs)/capture.tsx` T-288 queue:

- `pickFromGallery()` sets `pendingPicksRef = assets.slice(1)` and processes asset 0; when the draft clears (`resetDraft`, L415-419) it schedules `processNextPendingPick()` after 120ms.
- `processNextPendingPick()` (L360-383) shifts the next URI, processes it, and in its **`finally` (L377-381) schedules itself again after 120ms if `pendingPicksRef.current.length > 0`** — i.e. while the just-processed photo's review card is still open awaiting Save/Skip/Retake.

Trace with 3 selected photos A,B,C:
1. A processed → review A. Save → `resetDraft()` → timer → `processNextPendingPick()` shifts B (pending=[C]).
2. B processed (~1.2s+ narration) → review B shows. **finally sees pending=[C] → 120ms later starts C**: `clearDraftForShot()` + `processPhoto(C)` sets `draftId`/`originalUri`/attrs for C, overwriting/replacing B's review card (and racing B's state if still settling).

So 3+ selections silently drop/skip the middle photo(s); 2 selections (A+B) work because pending is empty after B. Only one advance path should exist.

## Fix

Remove the self-scheduling `finally` block in `processNextPendingPick` (L377-381). Advancement stays solely via `resetDraft()` (Save/Skip/Retake) — the draft must clear before the next queued pick starts. Keep camera `shoot()` clearing `pendingPicksRef` (L297) and gallery catch clearing it (L350). Optional: guard `processNextPendingPick` against `draftId !== null` / active `attrs` if defensive; add a small unit test if queue logic is extracted (pure helper `nextQueuedPick` / state transition).

## Gates

Mobile change → CI typecheck + arm64 green; independent review; no behavior change for single-pick or 2-pick flows. (T-288 original fix stays intact.)
- [2026-12-24 12:35 UTC] claimed (Rei). Fix: remove `processNextPendingPick` self-scheduling in finally (only resetDraft advances queue on Save/Skip/Retake); verify 3+ picks keep B draft open until user acts. CI/arm64 authoritative.
- [2026-12-24 12:38 UTC] implemented (Rei, branch `Rei/T-314`): removed the self-scheduling `setTimeout(processNextPendingPick, 120)` block from `processNextPendingPick`'s finally; queue now advances only from `resetDraft()` (Save/Skip/Retake), so with A,B,C the B review card stays open until the user acts, then C starts. Comment documents the T-314 clobber. No copy changes; CI/arm64 verify.
- [2026-12-24 16:50 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #186 merged `3fd0790a` (Marlow LGTM; lead diff verified; typecheck+tests+notebooks + arm64 12m22s PASS): removed `processNextPendingPick` self-scheduling finally; queue advances only from `resetDraft()` on Save/Skip/Retake. 3+ gallery picks keep B's review open until user acts. **done.**
