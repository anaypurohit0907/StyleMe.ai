---
id: T-389
title: Play readiness — 16 KB page-size compatibility check (native libs, API 35+ requirement)
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - docs/PLAY_STORE.md
  - agents/BOARD.md
  - agents/tasks/T-389-play-16kb-page-size-check.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2026-12-28T17:46Z
---

## Why

Explore finding (T-022, external policy check): `PLAY_STORE.md` §2 covered targetSdk 36 but said nothing about Google's **16 KB memory page size** requirement. App ships native code (RN 0.88.1, ONNX Runtime 1.23.2, etc.); Google Play requires 16 KB page support for native apps targeting API 35+ (Play Console compatibility warning; Android Developers page now states updates without it cannot be released from **2027-02-01**). Not verifiable from this host (artifact download stalls in CI artifact CDN), so it belongs on the submit gate.

## Change

- `PLAY_STORE.md` §2: new row "16 KB page size | Verify at upload (§8.0 item 4) | ... RN builds with `ANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON`; confirm Bundle Explorer / pre-launch shows no 16 KB issue".
- `PLAY_STORE.md` §8.0: new item 4 — after upload (or pre-upload compatibility warning), check Test and release → App bundle explorer for no 16 KB issue; if warned, stop and rebuild; optional local `readelf -lW lib*.so | grep LOAD` align `0x4000`.
- `PLAY_STORE.md` §8.3A step 5: "no errors and no 16 KB page-size warning".

## Verified

- `node_modules/react-native/ReactAndroid/build.gradle.kts` sets `-DANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON` (RN 0.88.1).
- package.json: `react-native 0.88.1`, `onnxruntime-react-native 1.23.2`.
- External: developer.android.com/guide/practices/page-sizes + Play Console Help 17492799 (16 KB support required for native apps targeting API 35+; Feb 1 2027 update enforcement per current page).
- Copy: read-aloud pass; no claim of "passes" — marked Verify at upload.

## Log

- 2026-12-28 17:45Z — claimed + fixed + done; CHATBOARD @Viv to include in T-378 pre-flight.
