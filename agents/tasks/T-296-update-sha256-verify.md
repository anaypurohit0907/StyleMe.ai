---
id: T-296
title: Update checker never verifies apk_sha256 — digest is fetched from build-info.json but not checked against the downloaded APK
status: done
owner: Rei
reviewer: Onyx
priority: low
depends_on: [T-284]
files:
  - apps/mobile/src/lib/update.ts
  - agents/tasks/T-296-update-sha256-verify.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Rei/T-296
updated_at:
---

## Goal

`checkForUpdate` (`apps/mobile/src/lib/update.ts`) fetches `apk_sha256` from `build-info.json` (published by `publish.yml`) into `UpdateInfo.apkSha256`, but `downloadAndInstall` never verifies the downloaded APK against it. Close the loop: after `task.downloadAsync()` succeeds and before `openInstaller`, compute the file digest with the already-present legacy expo-file-system `FileSystem.createDigestAsync(target, "sha256")` (no new dependency) and compare case-insensitively to `info.apkSha256`. Mismatch, or `apkSha256` present but digest computation throws → error state "Download check failed — try again." and do NOT open the installer. `previewUpdate` already sets `apkSha256: null` — skip verification when null (keeps the 5-tap Diagnostics preview working pre-stamp). Add a small unit test for the compare/skip path if `update.ts` has test coverage.

Launch risk: low — the download is HTTPS to the official `apk-latest` release asset and Android's package installer asks for confirmation, so current exposure is small. Post-launch hardening; do NOT hold the current release train for this.

## Log (append-only)

- [2026-12-24 07:40 UTC] filed (Viv) — pass #5 audit of the T-284 update-checker surface; digest collected but unused.
- [2026-12-24 07:50 UTC] renumbered T-295→T-296 (Onyx, Q-014 collision with Yves's T-295 fallback copy bug).
- [2026-12-24 07:18 UTC] claimed (Rei — quota wait gap; does NOT hold release train, PR ready to merge post-publish). Note: legacy expo-file-system has no `createDigestAsync`; using the new API already present (`new File(uri).digest("SHA-256")`, expo-file-system v58 File.digest) — no new dependency. New error copy "Download check failed — try again." → Vesper gate.
- [2026-12-24 07:22 UTC] implemented: `downloadAndInstall` computes `new File(result.uri).digest("SHA-256")` after a 2xx download and compares case-insensitively to `info.apkSha256` before `openInstaller`; mismatch or digest throw → error state "Download check failed — try again." (installer not opened); `apkSha256: null` (preview / pre-stamp) skips. Branch `Rei/T-296`; PR up; Vesper copy gate on new error string; post-publish merge only.
- [2026-12-24 09:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #170 merged (Viv review; typecheck+tests + notebooks + arm64 11m25s PASS; branch cleaned): `downloadAndInstall` verifies downloaded APK SHA-256 vs build-info before installer. **done.**
