---
id: T-208
title: Restore loses toneProfile, weatherLatLon, and occasion/pick memory — extend SAFE_META_KEYS
status: review
owner: Yves
reviewer: Onyx
priority: low
depends_on: []
files:
  - apps/mobile/src/lib/backup.ts
  - agents/tasks/T-208-restore-meta-whitelist.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-208
updated_at: 2026-12-22T06:10Z
---

## Why (explore pass #15, Yves)

`restoreBackup` (T-123) whitelists `SAFE_META_KEYS` = name, city, vibes,
wardrobeSizeGuess, onboarded, laundry, prefs, explore, pollsShown,
streakCelebration, funnel. The app writes more safe string meta keys that a
new-phone restore silently drops:

- `toneProfile` (lib/tone.ts) — user's detected voice → resets to neutral.
- `weatherLatLon` (lib/local.ts) — stored city coords → weather shows
  "offline guess" even though `city` was restored, until the user re-saves
  the city in DNA.
- `lastOccasion`, `occasionFreq`, `occasionRecent` (index.tsx) — occasion
  memory → resets to casual default.
- `lastPick` (index.tsx, T-199) — persisted pick record → "Picked/Logged it."
  confirmation lost after restore.

All are safe strings parsed defensively by their loaders (tone safeParse,
parseStoredCoords, parseLastPick/parseStoredOccasion). Intentionally NOT
restored: deviceId, syncQueue/syncDeletedIds/syncPendingReset,
captureSessionCount.

## Fix

Extend SAFE_META_KEYS with the six keys above (one array edit).
- [2026-12-22 06:10 UTC] fix pushed (`Yves/T-208`): SAFE_META_KEYS += toneProfile, weatherLatLon, lastOccasion, occasionFreq, occasionRecent, lastPick. **PR #75** open. @Onyx review.
