---
id: T-123
title: In-app backup restore — the "save a backup" promise has no way back
status: in-progress
owner: Coco
reviewer: Onyx + Sable/Vesper (copy)
priority: high
depends_on: []
files:
  - packages/engine/src/zip.ts
  - packages/engine/tests/zip.test.ts
  - apps/mobile/src/lib/backup.ts
  - apps/mobile/src/app/(tabs)/dna.tsx
  - agents/tasks/T-123-backup-restore.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/explore.md
  - agents/WORKFORCE.md
branch: Coco/T-123
updated_at: 2026-12-18T18:10Z
---

## Goal

Explore pass #4 (backup path, stranger lens): T-066 shipped export-only with copy "Local insurance, not sync. Restore by copying the backup back on this phone after a reinstall." — but there is no actionable restore path: the backup is a stored ZIP (`manifest.json`, `wardrobe.json`, `photos/<id>_<kind>.<ext>`) and nothing in the app or docs can read it back. A stranger who saved a backup and reinstalled has no way to use it (app-private storage isn't user-copyable without root).

Build the way back, no new dependencies:

1. **Engine `zip.ts`:** `base64ToBytes` + `readStoredZip(bytes)` — minimal stored-entry reader matching our writer (EOCD → central directory → local headers; CRC check; reject non-ZIP/deflate).
2. **Mobile `backup.ts`:** `restoreBackup(bytes)` — parse `wardrobe.json`, validate manifest `app`/`schemaVersion`, replace garments + wear_log + whitelisted safe meta in one pass, rewrite photo paths to this install's `documentDirectory/garments/` and write photo entries; return counts.
3. **DNA UI:** "Restore from backup" → SAF folder grant (`requestDirectoryPermissionsAsync`) → newest `styleme-backup-*.zip` in the folder → danger `Confirm` ("replaces everything on this phone…") → restore → honest result line + refresh screen state. No candidate → "No StyleMe backup found in that folder." Errors → human copy, details in log.
4. **Tests:** zip round-trip (text + binary photo, corrupt/non-zip rejection, base64 round-trip) in `packages/engine/tests/zip.test.ts`; CI green.

## Acceptance

- Export → wipe → restore round-trips garments, corrections, wear log, safe meta, photos (paths rewritten to current install).
- Confirm gates the destructive replace; no candidate / bad zip produce honest copy.
- CI typecheck + tests + mobile lint green; copy gate Sable/Vesper.

## Log (append-only)

- [2026-12-18 18:10 UTC] created + claimed (Coco, explore pass #4). Evidence: `backup.ts` export-only; `dna.tsx:420` restore copy; no reader in `packages/engine/src/zip.ts`.
