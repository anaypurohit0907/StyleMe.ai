---
id: T-164
title: CRITICAL — camera dies after 1 photo, relaunch required for every capture ("unusable piece of shit" per Anay's test)
status: done
owner: Coco
reviewer: Onyx
priority: critical
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/src/components/ui.tsx
  - tests/t164-capture-loop.yaml
  - agents/tasks/T-164-camera-dies-after-one-photo.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-164
updated_at: 2026-12-21T17:00Z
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

## Log (append-only)

- [2026-12-21 16:30 UTC] root cause found (code + expo-camera 58 source): `resetDraft()` bumped `cameraKey` after every save, remounting `CameraView`. expo-camera's `OnViewDestroys { view -> view.cleanupCamera() }` calls the process-wide `cameraProvider.unbindAll()`; the old instance's destroy raced the new instance's `createCamera()` bind and unbound the NEW camera's ImageCapture use case → every later `takePictureAsync` rejects with `ImageCaptureFailed` ("Failed to capture image") until app relaunch. Exactly matches Anay's 10-relaunch report (first shot works after launch; auto-save remount kills the camera). Secondary hardening: inline CameraView props (`style={{flex:1}}`, inline callbacks) changed identity every render, which triggers expo-camera's `OnViewDidUpdateProps -> recreateCamera()` path; stabilized with `CAMERA_STYLE` + `useCallback`.
- [2026-12-21 16:30 UTC] fix: `capture.tsx` — no key remount on save/retake (single mounted CameraView + ref reused; `resetDraft` no longer touches cameraReady/cameraKey); Retake (review-card path, camera was unmounted) sets cameraReady false so the fresh mount's onCameraReady gates the button; mount-error Retry unmounts the broken view for 150ms before remounting so the old cleanup's unbindAll completes first (`cameraMounted` + timer); stabilized CameraView props. Added Test Lab YAML `tests/t164-capture-loop.yaml` (5 consecutive captures without relaunch). Device/Test Lab rider pending CI + dispatch.
- [2026-12-21 16:45 UTC] Onyx review addressed (PR #33 @ `d87221f4`): (1) mobile lint purity errors gone — the extra unmount-cleanup useEffect tripped react-compiler purity analysis into flagging `Date.now()` in `shoot`; removed it (150ms retry timer is fire-and-forget). CI typecheck+tests+notebooks green, lint 0 errors. (2) cameraReady hazard fixed properly: verified review card is an early-return Screen (CameraView unmounted) while confident auto-save keeps `attrs` null so CameraView stays mounted. `resetDraft(fromReviewCard)` now sets `cameraReady(false)` only on the review-card save/retake path so the fresh mount re-gates on `onCameraReady`; auto-save path keeps the live camera's ready flag (clearing it there would never be re-set). `saveDraft(..., fromReviewCard)` threaded from `shoot` (false) vs `save()` (true). Test Lab t164 5-capture YAML dispatch pending APK artifact.
- [2026-12-21 16:55 UTC] PR #33 merged `0ce4183b` (Onyx; CI+lint green; T-165 slice 1 conflict resolved). Android build on `0ce4183b` green (run `50823499219`). Dispatched Firebase Test Lab `t164-capture-loop.yaml` (run `50826365458`, test_file_pattern=t164) on that exact APK — awaiting result before publish.
- [2026-12-21 17:00 UTC] **Test Lab PASS** — `t164-capture-loop.yaml` (1 automated test, 5 sequential captures on remote device) passed on APK from merged `0ce4183b` (android run `50823499219`, testlab run `50826365458`, artifact `testlab-results-50823499219.zip`: "Automated test(s) passed!"). **T-164 DONE** — publish candidate is the `0ce4183b` build (includes T-161 raw 0..1 + camera fix); publish awaits Anay's explicit go.
