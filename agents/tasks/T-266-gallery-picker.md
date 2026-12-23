---
id: T-266
title: Gallery picker — "select from gallery" in the capture flow (friend tester feedback, pre-release)
status: in-progress
owner: Marlow
priority: high
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/package.json
  - apps/mobile/app.json
  - tests/t266-gallery-pick.yaml
branch: Marlow/T-266
updated_at: 2026-12-23T08:30Z
---

## Goal

Anay's friend tested the APK: camera works, cutout is good, tagger works. But: **"not having a select from gallery option is very annoying."** He wants to add photos from his phone's gallery instead of only live camera captures. Anay agrees: "since we have trained on street photographs that should not be a problem."

## Design

- Add a **"Pick from gallery"** button on the capture screen (below the shutter, or in the top bar)
- Uses `expo-image-picker` with `mediaTypes: Images`, `allowsMultipleSelection: false` (one piece per shot, same as camera flow)
- After picking, the photo enters the **same pipeline** as a camera capture: segment → tag → review card → confirm → save
- The picked image goes through the same resize/normalize path (1024px, JPEG, EXIF rotation baked)
- No separate flow — it's just an alternate input source for the same capture pipeline

## Why this works with the current models

- The cutout model (T-233 retrained) handles non-white backgrounds at 70% IoU
- The slot classifier (T-203 worn head) handles street photos at 88%
- Gallery photos will typically be BETTER quality than camera captures (user chose them, likely better lit, better composed)
- The flywheel corpus (206k crops) includes flat-lays, street photos, and product shots — the models are domain-matched

## Acceptance

- "Pick from gallery" button visible on the capture screen
- Picked image flows through the identical tag/confirm/save pipeline
- Cutout + tagging + subtype all work on gallery photos
- Test Lab rider exercises the gallery path
- Vesper taste gate on the button copy
- [2026-12-23 08:10 UTC] claimed (Marlow — capture flow owner; tester feedback is direct pre-release demand). Design: expo-image-picker `launchImageLibraryAsync`, one image, enters the identical segment→tag→review pipeline (the shoot() body refactored to take a photo URI source; camera + gallery share it). Vesper gate on button copy.
- [2026-12-23 08:30 UTC] implemented on `Marlow/T-266`: (1) `processCapture(uri)` extracted — camera and gallery converge on the identical segment→tag→review pipeline (the segmenter already normalizes any source: EXIF baked, 1024px JPEG); (2) `pickFromGallery()` — expo-image-picker `launchImageLibraryAsync`, single image, cancel = no-op, permission denial = human copy; (3) "Pick from gallery" ghost button under Capture (disabled while busy); (4) expo-image-picker ~58.0.10 + app.json plugin entry; (5) rider `t266-gallery-pick.yaml` (4 steps, YAML-valid). funnel: both sources count as capture_shot. @Vesper gate on the two new strings.
