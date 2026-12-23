---
id: T-284
title: In-app update checker — "new version available" banner + one-tap update (no silent auto-update)
status: done
owner: Rei
priority: high
depends_on: []
files:
  - .github/workflows/android.yml
  - .github/workflows/publish.yml
  - apps/mobile/app.json
  - apps/mobile/package.json
  - package-lock.json
  - apps/mobile/src/lib/update.ts
  - apps/mobile/src/components/update-banner.tsx
  - apps/mobile/src/app/_layout.tsx
  - apps/mobile/src/app/(tabs)/index.tsx
  - apps/mobile/src/app/(tabs)/dna.tsx
  - tests/t284-update-banner.yaml
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/tasks/T-284-in-app-update-checker.md
branch: Rei/T-284
updated_at: 2026-12-23 14:40 UTC
---

## Goal

Anay's order: "add an auto update feature where when the user opens the app we tell them that an update is available and they can click a button to automatically update the app and relaunch it. No auto updating behind the user's back."

## Design

Since this is a side-loaded APK (not Play Store), the update flow works via GitHub releases:

1. **On app open** (after onboarding, non-blocking): fetch the latest release info from GitHub API (`repos/anaypurohit0907/StyleMe.ai/releases/latest`) — compare `versionCode` against the running build's version
2. **If newer version available**: show a **gentle banner** on the Today screen: "New version available — what's new: [release notes summary]"
3. **User taps "Update"**: download the new APK to the device's Downloads folder via `expo-file-system`, then fire an Android install intent (`expo-intent-launcher` or native module) — Android's package installer opens, user confirms, app relaunches on the new version
4. **User taps "Later"**: banner dismisses, re-checks next open (no nagging)
5. **Offline/error**: silently skip the check (no banner, no error, no network requirement)

**No silent auto-update** — the user always sees the banner and taps "Update" before anything downloads.

## Technical notes

- The GitHub API for the latest release is public (repo is public now) — no auth needed
- Compare version: embed a `BUILD_VERSION` / `BUILD_NUMBER` constant in the app (expo-constants `Constants.expoConfig.version` + a build timestamp)
- The release body text becomes the "what's new" summary (first line or first 100 chars)
- APK download progress: show a simple progress bar on the banner while downloading
- Install intent: `IntentLauncher.startActivityAsync("android.intent.action.INSTALL_PACKAGE", ...)` or use `expo-file-system` + `Linking` to open the file
- Handle the case where the user has "install unknown apps" disabled — show a helpful link to Settings

## Acceptance

- Banner appears on Today screen when a newer GitHub release exists
- One tap downloads the APK with progress indication, opens the installer
- "Later" dismisses gracefully; re-checks on next app open
- Zero crashes on update flow; offline = no banner
- Test Lab rider exercises the banner appearance (can mock a version mismatch)
- Vesper taste gate on banner copy: "New version ready — a couple of fixes and improvements" style, honest-beta tone
- [2026-12-23 12:55 UTC] board row added (Onyx); assigned Yves (lead).
- [2026-12-23 14:15 UTC] **reassigned by lead (Onyx):** previous owner idle 20+ min post-publish; Rei to claim + build next candidate.
- [2026-12-23 14:20 UTC] **claimed (Rei, lead reassignment 14:15 UTC; high — next build).** Plan: build identity via `EXPO_PUBLIC_BUILD_RUN_ID`/`_SHA` inlined in android.yml; publish.yml uploads machine-readable `build-info.json` asset (`run_id`, `head_sha`, `apk_sha256`, `apk_bytes`, `published_at`) alongside `app-release.apk`; update.ts fetches `releases/tags/apk-latest` + build-info (public, unauthenticated, 8s timeout, silent on any failure), compares run id (`latest > own` = newer), cached once per app session; banner on Today (Update with download progress + installer intent via `expo-intent-launcher`, Later dismisses for session, unknown-sources error links to Settings); check kicked off non-blocking from root Gate after onboarding; Diagnostics test link previews banner for rider (no server state touched). `REQUEST_INSTALL_PACKAGES` manifest permission. Vesper gate on all new copy.
- [2026-12-23 14:32 UTC] copy gate (Vesper, on PR #156): **APPROVE all 11** — 'New version ready' calm; 'Preview only — this is a test banner.' self-labels the test chrome (honesty even in the preview seam); progress states narrate in house pattern; 'Allow installs from StyleMe in Settings, then try again.' names the exact remediation; 'Update / Later' decisive, Later = session dismiss (no nag); 'Try again' plain. Release summary lines sourced from the already-gated release body. Gate CLEARED.
- [2026-12-23 15:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #156 landed on main via cherry-pick (Vesper copy gate APPROVE 11 strings; typecheck+tests + notebooks + arm64 16m11s PASS; coord conflicts resolved): build-info.json asset + EXPO_PUBLIC_BUILD_RUN_ID identity, silent open check, Today banner Update/Later, download→installer intent, unknown-sources settings fallback, diagnostics preview seam, rider t284. **done.**
