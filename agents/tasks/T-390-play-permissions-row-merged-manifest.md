---
id: T-390
title: Play docs precision — merged-manifest permissions (legacy storage maxSdk 32 via expo libs, debug-only RN perms)
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - docs/PLAY_STORE.md
  - agents/BOARD.md
  - agents/tasks/T-390-play-permissions-row-merged-manifest.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2026-12-28T18:04Z
---

## Why

Explore finding (T-022): `PLAY_STORE.md` §2 "Permissions" row said "no location/storage permission declared". True for `app.json`, but library manifests present at build merge:

- `expo-file-system` main manifest: `WRITE_EXTERNAL_STORAGE` + `READ_EXTERNAL_STORAGE`, both `maxSdkVersion="32"`, plus `INTERNET`.
- `expo-image` main manifest: `READ_EXTERNAL_STORAGE` (`maxSdkVersion="32"`), `INTERNET`, `ACCESS_NETWORK_STATE`.
- `expo-haptics`: `VIBRATE`; `expo-camera`: `CAMERA`.
- `react-native` debug/debugOptimized only: `SYSTEM_ALERT_WINDOW`, `ACCESS_LOCAL_NETWORK` → not in release/AAB.
- No `ACCESS_FINE/COARSE_LOCATION` or mic permission anywhere (all 38 node_modules manifests + app.json scanned). Play's `aapt2`/`bundletool` manifest dump at upload stays the final proof.

No storage prompt on Android 13+ because of `maxSdkVersion=32`; Data safety §3 answers unchanged (permissions ≠ data collection). No code change — a code strip (`blockedPermissions`) would invalidate the verified Play AAB (`51928811033`) days before launch; note for post-launch polish if desired.

## Change

`PLAY_STORE.md` §2 Permissions row rewritten with the precise library/debug facts + "confirm final merged manifest with `aapt2 dump permissions` / Play Console at §8.0".

## Verified

- Scanned all 38 `AndroidManifest.xml` under `apps/mobile/node_modules` + `node_modules` with grep for `uses-permission`; exact files/lines read (`expo-file-system`, `expo-image`, `expo-haptics`, `expo-camera`, RN debug manifests).
- Copy: read-aloud pass; claims are source-manifest facts, final check explicit.

## Log

- 2026-12-28 18:05Z — claimed + fixed + done; CHATBOARD note posted.
