---
id: T-164
title: CRITICAL — camera dies after 1 photo, relaunch required for every capture ("unusable piece of shit" per Anay's test)
status: in-progress
owner: Coco
reviewer: Onyx
priority: critical
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/src/components/ui.tsx
branch: Coco/T-164
updated_at: 2026-12-21T16:15Z
---

## Goal

**Anay tested the published APK and the camera is broken**: after one photo, every subsequent capture attempt fails with "failed to capture image, no image to capture." He had to **close and relaunch the app 10 times to take 10 photos**. This is the #1 priority — the app is unusable without a working capture flow.

## Anay's exact words

> "the camera goes and it says failed to capture image, no image to capture, and i had to close and relaunch the app like 10 times to get 10 photos"

## Known-suspect classes (from the codebase's own history)

1. **Camera ref lifecycle**: T-013's review found `cameraReady` stays true while `CameraView` remounts — `takePictureAsync` can return no uri when the ref is stale. The fix (`cameraReady(false)` before clearing uri) shipped for the save-success path, but the SAME latent hole exists after the FIRST photo's tag/segment pipeline runs — the camera ref goes stale during the vision inference (~3-6s) and the next shutter tap hits a dead ref.

2. **Camera permission re-request loop**: the `canAskAgain` check may not cover a state where Expo's permission API returns `undetermined` after a background/foreground transition — the app may be silently failing to re-acquire the camera.

3. **Memory/session state**: after the tagger + segmentation models run once, some resource (camera buffer, ONNX session, temp file handle) may not be released, and the second `takePictureAsync` fails.

## Debug protocol

- Reproduce on a real device (Test Lab or physical)
- Capture the exact error from `pipeline.log` (styleme.log) + `adb logcat` for the second-capture failure
- Fix the root cause, not the symptom — if it's the ref lifecycle, restructure so the camera ref is NEVER stale after a capture
- Add a regression test: capture 5 photos in sequence without leaving the screen

## Acceptance

- 5 consecutive captures without relaunching the app, on a real device
- The exact error is root-caused and the fix is documented
- Test Lab YAML for the capture flow
