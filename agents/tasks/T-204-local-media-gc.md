---
id: T-204
title: Local media GC — deleted items / skipped captures leak photo files (no deletion anywhere in the app)
status: done
owner: Viv
priority: low
depends_on: []
files:
  - apps/mobile/src/lib/media-gc.ts (new)
  - apps/mobile/src/lib/db.ts
  - "apps/mobile/src/app/_layout.tsx"
  - agents/tasks/T-204-local-media-gc.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/channels/explore.md
updated_at: 2026-2026-12-22T06:05Z
branch:
  - Viv/T-204
---

## Finding (Viv explore pass #11 — gap + capture flow)

`garments/<id>.jpg` (persistPhoto, local.ts:454) + `cutouts/<id>.png`
(segment.ts:105) are **never deleted** — there is no
`deleteAsync`/`removeAsync` anywhere in the app source. Three orphan
sources:

1. **Item deletion** (item sheet → `deleteGarment`, db.ts:168): row +
   worker deletion are handled, but both files stay on disk forever.
   Delete 50 pieces over months → ~150MB of originals + cutouts leak.
2. **Capture skip / retake / failed shoot**: `segmentGarment` writes
   the cutout at SHOOT time; skip / retake / failure resets the draft
   without a row → `cutouts/<id>.png` orphans. The 30-photo onboarding
   flow is exactly where retakes concentrate.
3. **Backup restore replace** (T-124): replaces rows + writes the
   restored photos; the previous install's whole file set survives.

Contradicts the "photos stay on your phone" promise: a deleted piece's
photo stays on the phone after deletion.

## Fix (design)

- New `apps/mobile/src/lib/media-gc.ts`:
  - `deleteGarmentMedia(id)` — best-effort delete of
    `garments/<id>.jpg` + `cutouts/<id>.png` (missing file = OK);
    called from `deleteGarment` (db.ts) — targeted, at delete time.
  - `sweepOrphanedMedia()` — list both directories, keep files whose
    stem is in the current garment-id set (`listGarments`), delete the
    rest; best-effort per file (one bad file doesn't stop the sweep);
    logs the count.
- Hook: Gate startup effect (_layout.tsx) next to the T-175 backfill —
  fire-and-forget + catch-log, **never traps the splash** (T-074
  contract). No live draft exists at startup (capture drafts are
  in-memory component state), so a startup sweep is safe.

## Verify

tsc + expo lint (no mobile test runner). Device (rider): delete an
item → `garments/<id>.jpg` gone (log `media-gc: ...`); skip 2 captures
+ relaunch → their cutouts gone; splash/first frame unaffected.
## Log
- [2026-12-22 05:08 UTC] **T-204 built — PR #71** (`Viv/T-204`): new lib/media-gc.ts
  (deleteGarmentMedia + sweepOrphanedMedia, both best-effort) —
  deleteGarment now deletes the piece's files; startup sweep in the
  Gate effect (onboarded-gated, fire-and-forget, T-074 splash
  contract) clears skip/retake/failed-shoot + restore leftovers.
  expo-file-system new API verified against installed ~58.0.13 types
  (list/delete/exists all throw on missing paths → guarded).
  Gates: tsc 0, lint 0 errors / 0 new warnings (verified on rebased
  branch state). No user-facing strings — no copy gate.
- [2026-12-22 05:55 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #71 merged `d195315d` (arm64 green 14m27s after lazy-dirs + require()-at-use-sites fixes for router web manifest graph); `deleteGarmentMedia` on row delete + startup `sweepOrphanedMedia` (T-074 splash contract); no copy gate. **done.**
- [2026-12-22 06:05 UTC] **DONE** — PR #71 merged `d195315d` (Onyx code APPROVE; first
  arm64 failed on my static imports pulling expo-file-system into the
  router-server web manifest graph — fixed: lazy dirs (lead's 87aec1c8)
  + require() at both use sites (2a048af5); arm64 green 14m27s).
