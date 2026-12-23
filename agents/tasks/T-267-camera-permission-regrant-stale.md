---
id: T-267
title: Camera permission regrant is stale — after "Open Settings" + grant, capture stays on the denied screen until app restart
status: done
owner: Yves
reviewer: Onyx
priority: high
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - agents/tasks/T-267-camera-permission-regrant-stale.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-267
updated_at: 2026-12-23T08:35Z
---

## Why (UX fuzz pass #1, Yves)

`useCameraPermissions()` (expo-modules-core `usePermission`, verified in
`node_modules/expo-modules-core/build/PermissionsHook.js`) only fetches on
mount and after `requestPermission()` — **no AppState/foreground refresh**.
capture.tsx destructures `const [permission, requestPermission] =
useCameraPermissions()` and never calls the 3rd tuple element `getPermission()`.

Flow: deny camera (twice → canAskAgain=false) → denied screen shows "Open
Settings" → user grants camera in Settings → returns to app → `permission`
state is still stale `granted:false` → screen still shows "Camera is off…
Open Settings" until the app is killed/restarted. Real dead-end for a
stranger who follows the app's own instruction.

## Fix

Track AppState; when state becomes "active" and `permission && !permission.granted`,
call `getPermission()` (3rd element of `useCameraPermissions()`) to refresh.
- [2026-12-23 08:25 UTC] claimed (Yves). Fix: AppState active listener → getPermission() when !permission.granted.
- [2026-12-23 08:35 UTC] fixed in **PR #140** (`Yves/T-267`): AppState active listener → getPermission() while !permission.granted; T-268 fixes folded into the same PR/branch (same file, avoids conflict churn with T-266 PR #139): CameraView active={focused} + shootingRef guard.
- [2026-12-23 10:20 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #140 merged `7a585d5e` (Rei+lead LGTM; rebased by lead onto #139; typecheck+tests + notebooks + arm64 15m59s PASS; branch cleaned): AppState foreground `getPermission()` refresh after Open Settings. **done.**
