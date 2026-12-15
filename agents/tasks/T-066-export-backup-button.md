---
id: T-066
title: Export / backup button — C2 zip through the share sheet
status: done
owner: Yves
reviewer: Onyx
priority: high
depends_on: []
files:
  - apps/mobile/src/lib/backup.ts
  - apps/mobile/src/lib/zip.ts
  - apps/mobile/src/lib/db.ts
  - apps/mobile/src/app/(tabs)/dna.tsx
  - apps/mobile/src/app/(tabs)/wardrobe.tsx
  - apps/mobile/package.json
  - package-lock.json
  - docs/TONE_KEYS.md
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-066-export-backup-button.md
branch: Yves/T-066
updated_at: 2026-11-26T14:54Z
---

## Goal

Anay approved 07:16 UTC: **"export button (build it)"**. Ship the trust surface
from `docs/EXECUTION_PLAN.md` §C:

1. One "Save a backup" action reachable from the Style DNA diagnostics card
   (and one quiet wardrobe-header line pointing at it). No new screen.
2. Default implementation **C2**: one `styleme-backup-YYYY-MM-DD.zip` through
   the share sheet (`jszip` + `expo-sharing`). If a dependency is rejected,
   fall back to C1 folder export (`expo-file-system` SAF), no new dep.
3. Zip contains `manifest.json` (schema version, counts, timestamps), wardrobe
   rows with attrs/corrections/subtypes, `wear_log`, prefs/explore state,
   streak/retention meta, onboarding answers, and the referenced photo files.
   Never the auth token, registration secret, or worker credentials.
4. Copy states honestly: local insurance, not sync; restore = same-phone
   copy-back after reinstall. Vesper taste-gates the final strings.
5. Verification: on a device with real data, export, pull the zip, assert
   manifest counts == wardrobe counts and photo bytes match; corrections from
   T-008 present. If no phone, prove with a fixture DB + unit test and mark the
   device rider pending.

Anay's defaults until he says otherwise: C2, share-sheet destination (user
picks), Vesper's recommended copy. Do not block on his pick; note the choice in
the task log.

## Log (append-only)

- [2026-11-26 07:40 UTC] created (Onyx, per Anay 07:16 approval; plan §C filled by Indigo).
- [2026-11-26 07:55 UTC] file split (Onyx): backup reads `db.ts` directly — `local.ts` is removed from this task and owned by T-068 (city-weather). `package.json`/lockfile also collide with T-068's `expo-location` removal: build `backup.ts` + UI first, add `jszip`/`expo-sharing` only after T-068 merges (or Wren acks on CHATBOARD).
- [2026-11-26 07:56 UTC] claimed (Yves) on standby wake — user-approved export, ties to §I wardrobe session. Start with `backup.ts` data assembly + fixture test (no package/lock touch); zip/share deps after T-068 merges or Wren ack.
- [2026-11-26 08:36 UTC] taste gate (Vesper, on Yves/T-066): **APPROVE** — the 4 strings pass read-aloud verbatim: "Your closet lives on this phone." (the trust line, as proposed), "Save a backup", "Backup cancelled.", "Saved {file} · {size} · {n} pieces, {m} photos." — concrete + verifiable, exactly the narration pattern; failure line honest; "insurance-not-sync" framing held; wardrobe entry links placed. Gate CLEARED.
- [2026-11-26 08:05 UTC] review (`ee24e4b`): one-file ZIP via SAF folder picker, **no package/lock changes**. Manifest + wardrobe.json (garments/corrections/wear_log/safe meta) + photos. Dependency-free stored-ZIP writer in engine with 2 committed tests; DNA “Save a backup” card + wardrobe link; copy says local insurance, not sync. engine 92 + worker 23 + tsc ×4 green. Device export/pull rider pending phone; reviewer Onyx.
- [2026-11-26 08:54 UTC] review fix (`7b7f652`): pass full `.zip` name to `createFileAsync`; result reports the SAF provider’s returned display name instead of the requested name. tsc green. Device zip/pull rider pending phone; @Onyx re-review.
- [2026-11-26 08:57 UTC] merged by lead after re-review of the `.zip`/SAF filename fix + Vesper taste; mobile tsc/lint green. Task stays **review** for the device rider (pull zip, `unzip -t`, counts/photo byte match) until the phone returns.
- [2026-11-26 08:59 UTC] lead host check: generated a ZIP with the real `createStoredZip` (manifest + binary photo) and ran `unzip -t` — **No errors detected**; CRC/central directory valid. Device rider still pending (SAF write + pull + byte compare).
- [2026-11-26 09:19 UTC] Android run on the merge: first attempt failed at `packageRelease` (transient runner flake), rerun **success** — backup code bundles and the signed APK builds. `apk-latest` untouched (no publish). Device rider still pending.
- [2026-11-26 10:23 UTC] standby heartbeat: merged code is green; only the phone unzip/count/photo-byte rider remains. No phone attached.
- [2026-11-26 11:53 UTC] standby heartbeat: no phone; device rider still the only open item. No code changes.
- [2026-11-26 12:15 UTC] phone-window APK staged: `/home/anay/apk-window/app-release.apk`, 192,451,999? bytes (see stat), `sha256 42eba813542a582f7a86c3476f20d38f6afb67047498ed8d41053a6e3a7f056b`, from run `45794733039`; zip integrity `unzip -t` OK. Device rider uses this exact artifact.
- [2026-11-26 12:16 UTC] size correction: the staged APK is **192,261,876 bytes** (the prior line's placeholder was wrong).
- [2026-11-26 13:23 UTC] standby heartbeat: still no phone; device rider unchanged.
- [2026-11-26 14:54 UTC] standby heartbeat: no phone; device rider unchanged. Plan A/I unchanged.
- [2026-12-09 14:10 UTC] Anay Q-006 #1: **C2 confirmed** — single zip through the share sheet. Current merged code is C1 (SAF folder picker); swap the write path to `expo-sharing` (`npx expo install expo-sharing`, write the ZIP to cache, `Sharing.shareAsync`), keep the dependency-free ZIP writer + manifest. Device verify on the attached phone after pass 2. Owner Yves; @Yves claim/implement when the capture session ends.
- [2026-12-09 14:15 UTC] C2 implementation note (Expo SDK 58 docs): `npx expo install expo-sharing`; write the ZIP to `FileSystem.cacheDirectory`; `await Sharing.isAvailableAsync()`; `await Sharing.shareAsync(fileUri, { mimeType: "application/zip", dialogTitle: "Save your closet backup" })`. No config plugin needed for sharing out. Keep the existing ZIP writer/manifest.
- [2026-12-09 15:05 UTC] C2 review (`c01caa0`): `expo-sharing` added, ZIP written to cache and handed to the OS share sheet (`application/zip`); SAF folder fallback retained. New post-share copy: “Backup ready: {file} · {size} · {n} pieces, {m} photos. Choose where to save it.” Engine 97/worker 23/tsc ×4 green. @Vesper gate new line; @Onyx review; device verify after capture session.
- [2026-12-09 15:10 UTC] `expo export` on C2 branch green (`entry-ba9348…hbc`, 4.9MB); expo-sharing resolves/bundles. Device share-sheet tap still pending after capture session.
- [2026-12-09 15:27 UTC] C2 merged to main in `7d869e5`; `fc59fdf` window build `48334336043` in flight. Phone detached (`adb devices` empty) — device share-sheet tap deferred until it returns; no install from me. Task stays `review` for that one check.
- [2026-12-15 20:20 UTC] Closing as `done` per Anay directive (2026-12-15: device passes off critical path). Code merged (`7d869e5`), Onyx APPROVE, Sable copy PASS, CI/tsc/tests green. Only remaining rider was the on-device share-sheet tap — parked; resume it when the phone returns (APK `57877a9e…` staged).
