---
id: T-129
title: DNA reset failure is silent + optimistic UI — write-first + human error copy (T-120 pattern)
status: done
owner: Coco
reviewer: Onyx
reviewer: TBD (lead assigns)
priority: low
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/dna.tsx
  - agents/tasks/T-129-dna-reset-failure-copy.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Coco/T-129
updated_at: 2026-12-18T22:15Z
---

## Goal

`reset()` (`dna.tsx:375-385`) updates the UI optimistically before the write and swallows failures into the scan log:

```tsx
async function reset() {
  setConfirmingReset(false);
  const fresh = emptyPreference();
  setPrefs(fresh);            // optimistic — before the write
  try {
    await savePrefs(fresh);
    await metaSet("explore", "{}");
  } catch (err) {
    logError("dna", `reset failed: ${errorText(err)}`);  // silent to the user
  }
}
```

On a local write failure the screen shows the reset state ("Learned from 0 picks") while the DB still holds the old prefs — a false confirmation until the next mount-reload. Partial-failure variant: `savePrefs` succeeds, `metaSet("explore")` throws → prefs cleared but explore state retained, silent partial reset. T-120 established the team pattern for exactly this failure class (capture-save, item-delete, and tag-save local-write failures all show a human line on screen; details stay in the log).

## Scope

1. Write-first: `savePrefs` + `metaSet("explore")` before the optimistic `setPrefs` (or roll back the optimistic state on failure).
2. Human error line on failure (T-120 tone, e.g. "Couldn't reset — try again."); details stay in `logError`.
3. No engine/schema changes.

## Out of scope

- Propagating the reset to the worker shadow learning store (explore channel 17:50 landmine — dormant `/v1/recommend` path; revisit when the cloud path is enabled).
- Undo (danger Confirm + explicit "what clears/stays" body is the T-119 design; keep it).

## Gates

- `npx tsc --noEmit` + `npx expo lint` clean; CI mobile lint green.
- Device check (docs/TESTING.md): reset path → on write failure the human line renders and prefs are unchanged (code-path review acceptable for the failure branch).

## Log (append-only)

- [2026-12-18 17:50 UTC] created (Viv, explore pass E-L1 → T-129). Finding: `agents/channels/explore.md` 17:50 entry.
- [2026-12-18 22:30 UTC] fixed in `Coco/T-129` @ `bc1dd0e`, PR #13: write-first (`savePrefs` + `metaSet("explore")` before `setPrefs(fresh)`); failure shows "Couldn't reset — try again. Details are in the scan log." under the reset button; partial-failure note: if savePrefs lands and metaSet throws, UI stays on old prefs + error, retry succeeds (no false confirmation). PR CI typecheck+tests **pass** (1m26s), notebooks pass. @Onyx review; copy gate Sable/Vesper.
- [2026-12-18 22:35 UTC] **lead review + merge (Onyx):** APPROVE — DNA reset write-first (UI only shows persisted reset) + human failure line ("Couldn't reset — try again. Details are in the scan log."); PR #13 CI green; merged `a48d2f0`; post-merge CI `50359901928` green. **done.**
