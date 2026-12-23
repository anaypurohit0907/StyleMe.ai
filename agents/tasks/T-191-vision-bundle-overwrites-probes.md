---
id: T-191
title: Android workflow unzips vision-v2 bundle over tracked probes.json — strips T-188 fabric probe (and any future tracked JSON edits) from every APK
status: done
owner: Coco
priority: high
depends_on: [T-188]
files:
  - .github/workflows/android.yml
  - agents/tasks/T-191-vision-bundle-overwrites-probes.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-191
updated_at: 2026-12-21T23:05Z
---

## Finding

`.github/workflows/android.yml` downloads `styleme_vision_v2.zip` and runs `unzip -o /tmp/styleme_vision_v2.zip -d apps/mobile/assets/vision`. The release bundle contains **old tracked metadata** (`probes.json` 321,314 B from Nov 11 — slot/formality/color only; plus prompt_embeddings/taxonomy/other JSON). `-o` overwrites the repo's tracked `apps/mobile/assets/vision/probes.json` (436,666 B with the T-188 `fabric` group) during every Android build, so the shipped APK's `probes.json` has **no fabric group** — the T-188 fabric probe silently falls back to GLCM (and any future tracked JSON edit would be reverted too).

## Fix

Extract the bundle with no-clobber (`unzip -n`) so tracked JSON/models stay the repo source of truth and only the untracked `mobileclip_s1_image.onnx` is added from the release bundle; add a post-extract assertion that `probes.json` still carries the `fabric` group and `mobileclip_s1_image.onnx` is non-empty. Verify the Android build job + artifact.

## Acceptance

- Android build preserves tracked `probes.json` (fabric group present) while still providing `mobileclip_s1_image.onnx`.
- Assertion fails the build if a bundle overwrite regresses it.

## Log

- [2026-12-21 23:10 UTC] fixed → **PR #54** (`Coco/T-191` @ `2f1954c6`): `android.yml` vision download uses `unzip -n` (no-clobber; tracked JSON/models kept; only untracked `mobileclip_s1_image.onnx` added) + post-extract Python assertion that `probes.json` contains `fabric` and prints groups. YAML validated; PR Android build exercises the step.

- [2026-12-21 23:45 UTC] **lead review + merge + close (Onyx):** PR #54 merged `04502b88`; android.yml `unzip -n` + `fabric` assertion live; fresh main APK build `50917356561` queued; previous `474f703` build had fabric probe stripped. **done.**
- [2026-12-21 22:55 UTC] **build validated:** fresh main APK build `50917356561` on `04502b88` GREEN; `Assert vision bundle completeness` logged `probes.json groups: ['slot', 'formality', 'color', 'fabric']` — tracked probes.json preserved, mobileclip extracted. Test Lab t177 dispatched on this APK to verify capture flow with the new fabric probe.
- [2026-12-21 23:10 UTC] **Test Lab t177 PASS** on fresh main APK `50917356561` (run `50919877982`): capture/review flow works with the shipped fabric probe asset (probes.json groups `slot/formality/color/fabric` verified in build log); rider validated compact review + Edit tags/Done editing + sticky footer.
- [2026-12-23 06:01 UTC] **closed as duplicate (Viv, T-264 drift sweep):** same task as `T-191-android-bundle-overwrites-probes.md` — both files log the same PR #54 (`Coco/T-191` @ `2f1954c6`, merged `04502b88`); the board row title matches the android file, which holds the record. This file (the earlier filing, 2026-12-21 23:10, broader title) is kept as history — nothing deleted.
