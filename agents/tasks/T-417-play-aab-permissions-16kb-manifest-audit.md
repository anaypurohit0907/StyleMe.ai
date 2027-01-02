---
id: T-417
title: CRITICAL — Play AAB manifest + 16 KB audit: unexpected RECORD_AUDIO/SYSTEM_ALERT_WINDOW/USE_BIOMETRIC/USE_FINGERPRINT merged; libonnxruntimejsihelper.so 4 KB-aligned → block upload, fix config, rebuild, re-verify
status: done
owner: Vesper
priority: critical
depends_on: []
branch: Vesper/t-417-play-manifest-16kb
files:
  - apps/mobile/app.json
  - docs/PLAY_STORE.md
  - agents/BOARD.md
  - agents/tasks/T-417-play-aab-permissions-16kb-manifest-audit.md
  - agents/tasks/T-390-play-permissions-row-merged-manifest.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2027-01-02T12:53Z
---

## Why — byte-level audit of the actual Play AAB (T-385/T-378's deferred check)

Downloaded Play artifact `17904764094` (zip 178,318,420 B → `app-release.aab` 178,954,994 B, sha256 `ee0c3fae2e17b749e5f84fd485e6be29a3c972c023df57e9b1a65223586ba742`) via the REST zip URL (works on this host). Inspected with `aapt2 dump xmltree` on `base/manifest/AndroidManifest.xml` + `readelf -lW` on 38 arm64 `.so` files.

### Finding A — merged manifest has 4 unexpected permissions (docs claimed absent/debug-only)

11 `<uses-permission>` entries in `base/manifest/AndroidManifest.xml`:

1. `android.permission.CAMERA` (expected)
2. `android.permission.INTERNET` (expected)
3. `android.permission.READ_EXTERNAL_STORAGE` maxSdkVersion=32 (legacy, documented)
4. **`android.permission.RECORD_AUDIO`** ← unexpected. Source: `expo-image-picker` plugin `withAndroidImagePickerPermissions` adds `RECORD_AUDIO` unless `microphonePermission: false` (`expo-image-picker@58.0.10 plugin/src/withImagePicker.ts` L64-67). app.json only set `photosPermission`.
5. **`android.permission.SYSTEM_ALERT_WINDOW`** ← unexpected. Source: Expo base manifest template (`@expo/config-plugins/build/plugins/withAndroidBaseMods.js` L59 "OPTIONAL PERMISSIONS").
6. `android.permission.VIBRATE` (expected)
7. `android.permission.WRITE_EXTERNAL_STORAGE` maxSdkVersion=32 (legacy, documented)
8. `android.permission.ACCESS_NETWORK_STATE` (expected)
9. **`android.permission.USE_BIOMETRIC`** ← unexpected (androidx.biometric AAR manifest via expo-secure-store; app uses SecureStore without requireAuthentication)
10. **`android.permission.USE_FINGERPRINT`** ← unexpected (same)
11. `com.o_anay.styleme.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` (React Native internal, normal)

`REQUEST_INSTALL_PACKAGES`: **0 hits — correctly stripped** ✓ (T-384 works).
No location permission ✓.

Consequences if uploaded as-is: Play listing shows Microphone + Overlay/display-over-apps; `SYSTEM_ALERT_WINDOW` is a restricted Play permission (policy scrutiny/rejection risk); privacy policy says mic not used; Data safety declares no audio. **Docs earlier claimed "microphone explicitly off" / "SYSTEM_ALERT_WINDOW debug-only" (T-390) — wrong.** T-390 file gets a correction note.

### Finding B — 16 KB page alignment: 1 of 38 native libs is 4 KB-aligned

- 37/38 `base/lib/arm64-v8a/*.so` LOAD segments min align `0x4000` (16 KB) ✓
- **`libonnxruntimejsihelper.so`** (135,888 B; built by `onnxruntime-react-native@1.23.2` CMake target `onnxruntimejsihelper`) LOAD align **`0x1000` (4 KB)** ✗ — not compatible with Google Play's 16 KB page-size requirement for apps targeting API 35+ (Play Console compatibility flag; updates blocked from 2027-02-01; 16 KB devices need every lib loadable).
- `onnxruntime-react-native@1.24.3` exists on npm (CMake rewritten, new `onnxruntimejsi` target, links ReactAndroid+fBjni) but sets no explicit 16 KB linker flag (`-Wl,-z,max-page-size=16384` / `ANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON`); alignment of rebuilt lib must be verified after upgrade or a CMake args patch. Blocks: an ORT upgrade needs API/typing check + device smoke.
- Could also force via dependency gradle `externalNativeBuild.cmake.arguments += -DANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON` / NDK minSdk 23+ linker flag if supported; test on CI artifact.

## Fix (this PR)

- `apps/mobile/app.json`:
  - `expo.android.blockedPermissions`: `["android.permission.RECORD_AUDIO", "android.permission.SYSTEM_ALERT_WINDOW", "android.permission.USE_BIOMETRIC", "android.permission.USE_FINGERPRINT"]` (manifest-merger `tools:node="remove"`; applies to sideload + Play builds).
  - `expo-image-picker` plugin props add `"microphonePermission": false` (plugin also blocks RECORD_AUDIO from any package).
- `docs/PLAY_STORE.md` §0/§2/§8.0 marked **UPLOAD HOLD (T-417)** for artifact `17904764094`; permissions + 16 KB rows rewritten with verified byte-level facts.
- **16 KB ORT lib**: open after PR (needs dependency/CMake decision + rebuild verify) — tracked here; do not upload any rebuilt AAB until all 38 libs show `0x4000`.

## Verification after CI rebuild

1. Trigger from main push touching `apps/mobile/**` (CI android.yml `build` + `play-aab` jobs).
2. Download `styleme-play-aab-release` via REST zip (curl + token; works here) → `aapt2 dump xmltree` manifest: confirm **no** RECORD_AUDIO/SYSTEM_ALERT_WINDOW/USE_BIOMETRIC/USE_FINGERPRINT; REQUEST_INSTALL still absent; CAMERA/INTERNET/ACCESS_NETWORK_STATE/VIBRATE/legacy storage present.
3. Unzip `base/lib/arm64-v8a/*.so` → `readelf -lW` all LOAD min align `0x4000` (must include ORT jsi lib fix).
4. Record new artifact id/run/sha/bytes → update PLAY_STORE §0/§2/§8.0, T-409 expiry, T-378/T-385 notes.

## Evidence commands

```bash
TOK=$(gh auth token)
curl -sL -H "Authorization: Bearer $TOK" -H "Accept: application/vnd.github+json" -o aab.zip \
  https://api.github.com/repos/anaypurohit0907/StyleMe.ai/actions/artifacts/17904764094/zip
unzip -o -q aab.zip -d aab && sha256sum aab/*.aab   # ee0c3fae…, 178,954,994 B
unzip -p aab/app-release.aab base/manifest/AndroidManifest.xml > manifest.bin
# aapt2 dump xmltree needs APK-like zip; wrap manifest in fake.apk (see T-022 log 12:57Z)
unzip -q aab/app-release.aab 'base/lib/arm64-v8a/*.so' -d libs
readelf -lW libs/base/lib/arm64-v8a/*.so | grep LOAD
```

## Log

- 2027-01-02 12:57Z — audit found both issues; app.json + docs fix on branch `Vesper/t-417-play-manifest-16kb`; PR opened; **UPLOAD HOLD** posted.

- 2027-01-02 13:47Z — **FINAL AUDIT PASS + HOLD LIFTED.** Final merged build `53303213078` (@7a2caa2f) Play AAB artifact `18467699664` (zip 178,318,008 B → `app-release.aab` 178,954,817 B, sha256 `3b29657f0c5a4b10d06eff5de0155e4cff16707d2b933602a9a7dab9aef7b815`): manifest = CAMERA, INTERNET, READ/WRITE_EXTERNAL_STORAGE (maxSdk 32), VIBRATE, ACCESS_NETWORK_STATE, DYNAMIC_RECEIVER only — no REQUEST_INSTALL_PACKAGES, no RECORD_AUDIO/SYSTEM_ALERT_WINDOW/USE_BIOMETRIC/USE_FINGERPRINT, no location; 38/38 arm64 libs `0x4000` (jsihelper 0x4000×3); versionName 0.1.0 / versionCode 1 / targetSdk 36. Onyx independent audit same numbers; durable archive release `play-aab-2027-01-02`; old artifact 17904764094 blocked/never upload (archive deleted). PLAY_STORE/LAUNCH_READINESS/RELEASE/ops card updated.
