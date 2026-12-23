---
id: T-266
title: Gallery picker — "select from gallery" in the capture flow (friend tester feedback, pre-release)
status: done
owner: Rei
reviewer: Onyx
priority: high
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/package.json
  - package-lock.json
  - apps/mobile/app.json
  - tests/t266-gallery-picker.yaml
  - agents/tasks/T-266-gallery-picker.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-266
updated_at: 2026-12-23T08:25Z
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
- [2026-12-23 08:25 UTC] claimed (Rei — friend feedback / Anay pre-release priority). Plan: add `expo-image-picker` (SDK 58 matching version), "Pick from gallery" button on capture screen (below shutter), extract shoot() post-photo pipeline into shared `processPhoto(uri)` so gallery pick flows identically segment→tag→review→confirm/save; single selection; gallery permission handled by system picker; add Test Lab rider t266; Vesper copy gate on button/permission copy. Branch `Rei/T-266`.
- [2026-12-23 08:45 UTC] **Coco duplicate claim released** — Rei claimed T-266 on main first; Coco claimed from stale read and made zero code edits; restored Rei's task/board ownership. (Marlow also has branch `Marlow/T-266` — lead/Rei/Marlow to deconflict.)
- [2026-12-23 09:55 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #139 merged (Vesper copy gate APPROVE on Pick from gallery/permission copy; typecheck+tests + notebooks + arm64 15m30s PASS; branch cleaned): gallery picker via expo-image-picker, shared processPhoto pipeline (camera+gallery identical), review/editor returns above camera-permission gates, rider t266. Duplicate PR #144 closed. **done.**
