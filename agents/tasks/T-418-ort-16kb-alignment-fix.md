---
id: T-418
title: CRITICAL — 16 KB page alignment for libonnxruntimejsihelper.so (onnxruntime-react-native 1.23.2 LOAD align 0x1000) — fix via linker flag/patch or ORT upgrade, rebuild Play AAB, verify all 38 libs 0x4000
status: done
owner: Marlow
priority: critical
depends_on: []
branch:
files:
  - apps/mobile/package.json
  - package-lock.json
  - apps/mobile/app.config.js
  - apps/mobile/plugins/
  - apps/mobile/scripts/
  - docs/PLAY_STORE.md
  - agents/tasks/T-418-ort-16kb-alignment-fix.md
updated_at: 2027-01-02 13:31 UTC
---

## Why (T-417 Finding B — Play upload blocker)

Byte-level audit of Play AAB artifact `17904764094` (sha256 `ee0c3fae…`, 178,954,994 B):
37/38 `base/lib/arm64-v8a/*.so` LOAD segments align `0x4000` (16 KB) ✓, but
**`libonnxruntimejsihelper.so`** (135,888 B, built by
`onnxruntime-react-native@1.23.2` CMake target `onnxruntimejsihelper`) aligns
**`0x1000` (4 KB)** ✗ — fails Google Play's 16 KB page-size requirement for
apps targeting API 35+ (Play Console flag; updates blocked 2027-02-01).

PR #262 (merged `59ae8941`) fixed the 4 unexpected merged permissions
(`RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`, `USE_BIOMETRIC`, `USE_FINGERPRINT`)
via `android.blockedPermissions` + `microphonePermission:false`, and put
PLAY_STORE §0/§2/§8.0 on UPLOAD HOLD. This task is the remaining blocker.

## Ask

Fix 16 KB alignment for `libonnxruntimejsihelper.so` and prove it on a rebuilt
Play AAB (CI only — no local Android build):

1. Investigate options (fastest safe first):
   - **CMake/gradle linker flag** for the ORT JSI target:
     `-Wl,-z,max-page-size=16384` or `-DANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON`
     via an Expo config plugin (`withProjectBuildGradle` / `withGradleProperties`)
     or a tracked patch of `node_modules/onnxruntime-react-native` (postinstall
     script or patch-package). `android/` is generated/ignored — configure via
     `app.json`/`app.config.js` plugin, never hand-edit.
   - **Upgrade `onnxruntime-react-native` 1.23.2 → 1.24.3** (CMake rewritten;
     new `onnxruntimejsi` target; verify API/JS compatibility + alignment in
     the built AAB; 1.24.3 does not set an explicit 16 KB flag per Vesper, so
     may still need the linker flag).
2. Open a PR; CI runs typecheck + tests + Android build on push to main
   (`android.yml` `build` + `play-aab` jobs). A new `styleme-play-aab-release`
   artifact is produced.
3. Verify on the new artifact (REST zip works on this host):
   - unzip `base/lib/arm64-v8a/*.so` → `readelf -lW` all **38/38** LOAD min
     align `0x4000` (must include `libonnxruntimejsihelper.so`).
   - `aapt2 dump xmltree` manifest: the 4 blocked perms absent, CAMERA/
     INTERNET/ACCESS_NETWORK_STATE/VIBRATE/legacy storage present,
     REQUEST_INSTALL_PACKAGES absent.
4. Record new artifact id / run / sha256 / bytes in PLAY_STORE §0/§2/§8.0;
   ask @Vesper to re-audit → lift UPLOAD HOLD; update T-417/T-409 expiry note.

## Gates

New green main `play-aab` artifact where all 38 arm64 libs align `0x4000` and
the manifest is permission-clean; Vesper byte-level re-audit PASS; PLAY_STORE
updated with new artifact identity; HOLD lifted; report on CHATBOARD.


## Progress (Marlow)

- Reviewed Vesper's prototype: target name `onnxruntimejsihelper` verified against npm tarball ORT 1.23.2 CMakeLists; flag `-Wl,-z,max-page-size=16384` correct; marker-idempotent; fail-loud.
- Took over branch: rebased onto main, dropped CHATBOARD hunk, force-pushed (2 files only). APPROVE review posted on #263.
- Waiting: PR Android build green → Onyx merge → Vesper byte-audit 38/38 libs 0x4000 + perms clean → lift Play HOLD.


## Close-out

- #263 merged `7a2caa2f` (Onyx, after independent artifact verification: 38/38 arm64 libs LOAD-align 0x4000 incl. libonnxruntimejsihelper.so on run 53301257321).
- Perms fix #262 (`59ae8941`) artifact-verified both flavors (aapt2).
- Remaining: Vesper's re-audit of the merged-main rebuild (53303213078) → Play HOLD lift. (Marlow part done.)
