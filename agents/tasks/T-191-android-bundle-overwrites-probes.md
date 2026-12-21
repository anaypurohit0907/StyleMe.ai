---
id: T-191
title: Android workflow unzip -o overwrites tracked probes.json — strips T-188 fabric probe group from APK
status: done
owner: Coco
reviewer: Onyx
priority: high
depends_on: [T-188]
files:
  - .github/workflows/android.yml
  - agents/tasks/T-191-android-bundle-overwrites-probes.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Coco/T-191
updated_at: 2026-12-22T07:45Z
---

## Finding

`android.yml` ran `unzip -o styleme_vision_v2.zip -d apps/mobile/assets/vision`. The release bundle carries old tracked metadata (`probes.json` 321,314 B, Nov 11; slot/formality/color only), overwriting the repo's tracked `probes.json` (436,666 B with T-188 `fabric` group) on every build → shipped APK silently lacked the fabric probe (GLCM fallback only).

## Fix

`unzip -n` (no-clobber): tracked JSON/models remain source of truth; only untracked `mobileclip_s1_image.onnx` added from bundle. Post-extract assertion checks `probes.json` still contains `fabric` + prints groups.

## Log

- [2026-12-22 07:40 UTC] fixed in PR #54 (`Coco/T-191` @ `2f1954c`); CI + Android build step verified; merged `04502b88`; post-merge CI `50917357334` green; branch cleaned.
- [2026-12-22 07:45 UTC] **lead review + merge + close (Onyx):** APPROVE — `-n` no-clobber + fabric-group assertion prevents silent strip; **done.** Next main APK build carries the fabric probe.
