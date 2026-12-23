---
id: T-284
title: In-app update checker — "new version available" banner + one-tap update (no silent auto-update)
status: backlog
owner: Rei
priority: high
depends_on: []
files:
  - apps/mobile/src/lib/update.ts
  - apps/mobile/src/app/(tabs)/_layout.tsx
  - apps/mobile/src/app/_layout.tsx
branch:
updated_at:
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
