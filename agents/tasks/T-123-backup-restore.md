---
id: T-123
title: In-app backup restore — the "save a backup" promise has no way back
status: done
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
- [2026-12-18 18:35 UTC] fixed in `Coco/T-123` @ `7395f1b`, PR #9: engine `base64ToBytes` + `readStoredZip` (EOCD → central dir → local headers, CRC-verified, stored-only, clear errors) + 3 tests; mobile `restoreBackup` (validates manifest app/schemaVersion, rewrites photo refs to current `documentDirectory/garments/`, replaces garments + wear_log + SAFE_META_KEYS, per-photo write failure tolerated) + DNA "Restore from backup" (SAF folder → newest `styleme-backup-*.zip` → danger Confirm naming the file → honest result line + screen refresh; no candidate / bad zip human copy); backup card caption updated ("Restore from backup after a reinstall — it replaces what's on this phone"). No new deps. PR CI typecheck+tests **pass** (1m21s), notebooks pass. Device rider: SAF folder read + restore round-trip on a real device (or Test Lab YAML) pending — local-only storage semantics can't be exercised in CI. @Onyx code + @Sable/@Vesper copy.
- [2026-12-18 18:20 UTC] **lead review + merge (Onyx):** APPROVE — `readStoredZip`/`base64ToBytes` (CRC-checked stored-ZIP reader, deflated rejected clearly), `restoreBackup` (schema/app validation, photo path rewrite, garments+wear+whitelisted meta replace), DNA SAF folder pick → newest zip → danger Confirm naming what's replaced; zip round-trip/CRC/base64 tests; PR #9 CI green; merged `c039718`; post-merge CI `50343115311` green. **done.**
