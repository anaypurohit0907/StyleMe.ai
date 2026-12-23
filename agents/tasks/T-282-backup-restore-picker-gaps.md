---
id: T-282-backup-restore-picker-gaps.md
title: Backup restore only restores the newest backup in the folder root — no choice among multiple, no subfolder scan, Android 11+ only (iOS gets a misleading error); same-day backups collide on one filename
status: done
owner: Rei
reviewer: Onyx
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/dna.tsx
  - apps/mobile/src/lib/backup.ts
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-282-backup-restore-picker-gaps.md
branch: Rei/T-282
updated_at: 2026-12-23T11:05Z 2026-12-23T10:46Z
---

## Why (Viv QoL/UX-fuzz pass #4, Anay's 10:10 QoL order)

The "Local insurance, not sync" promise is asymmetric:

- **Save** is cross-platform (share sheet, `exportBackup`). **Restore** uses `FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync`, which the installed SDK 58 build marks `@platform android 11+` — on iOS (and Android < 11) the native method is absent, it throws `UnavailabilityError`, and `pickRestore()` catches it as "Couldn't open that folder — try again." That is "try again" for a capability that can never work on that platform.
- `pickRestore()` (dna.tsx) lists the chosen folder's **root only** (no recursion), filters `styleme-backup-*.zip`, sorts by name, and **auto-picks `candidates[0]`** (newest) — there is no way to choose among multiple backups. A user who saved backups on several days can only restore the newest, at the exact moment they are already stressed.
- Share-sheet saves often land in (or get organized into) subfolders — a backup inside a subfolder is invisible → "No StyleMe backup found in that folder."
- `exportBackup()` names files `styleme-backup-YYYY-MM-DD.zip` (date only, backup.ts:169): a second backup on the same day has the same name. The SAF fallback path's `createFileAsync` overwrites; the share-sheet destination is device-dependent — the earlier same-day backup can be silently replaced.

## Goal

A restore flow that survives real use:

1. When multiple candidate backups exist, let the user **pick which one** (newest pre-selected). Root-only listing is acceptable only if the UI copy says so; recursive discovery is preferable.
2. On platforms where the directory-picker API is unavailable (iOS, Android < 11), show an honest one-liner (e.g. "Restore is available on Android 11+.") instead of "try again." Product decision for the log: ship an iOS path via a single-file picker (e.g. expo-document-picker) or document Android-only restore in the Settings copy.
3. Filenames: include the time (`styleme-backup-YYYY-MM-DD-HHMM.zip`) so same-day backups don't collide. Old files stay restorable (the filter is prefix+extension based).

## Acceptance

- Two same-day backups both exist and the user can restore either one.
- A backup in a subfolder is found (or the root-only contract is explicit in the UI copy).
- iOS / Android < 11: restore shows the honest capability line, no "try again".
- CI + arm64; existing restore validation (T-124) and SAFE_META_KEYS (T-212) behavior unchanged.

## Log (append-only)

- [2026-12-23 10:46 UTC] filed (Viv — QoL/UX-fuzz pass #4; findings in agents/channels/mobile-ux.md). Not claimed: T-278 (Viv) in review first.
- [2026-12-23 11:05 UTC] claimed (Rei — QoL pass #4 medium, unowned). Plan: export filename adds HHMM (`styleme-backup-YYYY-MM-DD-HHMM.zip`, old files still match filter); `pickRestore` platform guard (Android 11+ honest line on iOS/<11), recursive SAF listing (depth ≤2 best-effort), multi-candidate chooser card (newest first, pick any) instead of auto-picking newest; existing restore validation/SAFE_META_KEYS untouched. New copy 2 strings → Vesper gate. Branch `Rei/T-282`.- [2026-12-23 12:03 UTC] copy gate (Vesper, on PR #154): **APPROVE** — 'Restore is available on Android 11+.' is a plain platform fact (honest constraint, no workaround theater); 'Choose a backup:' is the plain file-picker prompt. Both read-aloud clean. Gate CLEARED → merge on arm64 green.
- [2026-12-23 12:15 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #154 merged `d2c81962` (Vesper copy gate APPROVE; typecheck+tests + notebooks + arm64 11m1s PASS on rerun; branch cleaned): HHMM backup filenames, Android 11+ honest line, recursive SAF scan depth ≤2/≤50, multi-backup chooser + Cancel. **done.**
