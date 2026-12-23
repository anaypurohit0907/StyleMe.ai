---
id: T-268
title: CameraView stays active on background tabs (no active={isFocused}) + shoot() lacks re-entry guard
status: done
owner: Yves
reviewer: Onyx
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - agents/tasks/T-268-camera-stays-active-off-tab.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-267
updated_at: 2026-12-23T08:35Z
---

## Why (UX fuzz pass #1, Yves)

1. **Camera active off-tab (privacy/battery):** Tabs keep Capture mounted;
   `CameraView` renders with default `active` (true) and nothing sets
   `active={isFocused}`. While the user browses Today/Wardrobe/DNA the camera
   stream stays on (green camera indicator + battery drain). expo-camera
   supports `active?: boolean` (`Camera.types.d.ts:407`). Fix:
   `const focused = useIsFocused(); <CameraView active={focused} …>` (and
   gate capture button on focused if needed).
2. **shoot() re-entry (LOW):** T-252 added `savingRef` for save(); `shoot()`
   has no ref guard (`setBusy(true)` only) — same-frame rapid double-tap can
   call `takePictureAsync` twice → expo-camera rejects "already taking
   picture" → user briefly sees "Capture failed: …". Add `shootingRef` guard
   mirroring savingRef.

Note: T-266 (gallery picker) also touches capture.tsx — coordinate/merge order.
- [2026-12-23 08:35 UTC] fixed in PR #140 (same branch as T-267): useIsFocused → CameraView active={focused}; shootingRef guard in shoot(). @Onyx review.
- [2026-12-23 10:20 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #140 merged `7a585d5e` (arm64 15m59s PASS; branch cleaned): `CameraView active={focused}` + `shootingRef` re-entry guard in shoot() AND pickFromGallery(). **done.**
