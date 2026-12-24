---
id: T-293
title: Refresh apk-latest screenshots — stale Dec-9 set shows old Style DNA tab/dark theme; capture shot has black view + no Capture button
status: in-progress
owner: Indigo
reviewer: Onyx
priority: medium
depends_on: [T-292]
files:
  - docs/release-page.md
  - agents/tasks/T-293-refresh-release-screenshots.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-24T05:20Z
---

## Why (T-292 vision analysis of `apk-latest` screenshot assets)

Vision read of the 3 release screenshot assets (`screenshot-today.png`, `screenshot-wardrobe.png`, `screenshot-capture.png`, 1080x2392) shows they are the old Dec-9 device-pass set:
- bottom tab says "Style DNA" (now Settings); old dark/rust accent (not Nightowl/amber); Today card/old layout;
- `screenshot-capture.png` is a black camera view with the dashed frame + "Fill the frame with one piece." and **no visible Capture button** (hidden/absent) — unusable as a release screenshot.
These are what testers see on `apk-latest`; refresh all 3 from the current build (after critical fixes T-288/T-289/T-290 + T-291 themes), verify with vision, and replace release assets via `gh release upload --clobber` (keep same names).

## Acceptance

- 3 screenshots show current UI (Nightowl default, Settings tab, visible Capture/gallery buttons, clean cutouts) with no overlap/clipping; vision check passes.
- `apk-latest` assets updated; release body unchanged; note in `docs/release-page.md` if needed.

## Log (append-only)

- [2026-12-24 05:20 UTC] filed (Coco, T-292 vision analysis of release screenshots).
- [2026-12-24 06:10 UTC] claimed (Indigo — packaging lane). Plan: source fresh screenshots from the CURRENT 19-rider matrix on exact run `51518676324` (all critical fixes T-288/289/290/291 + T-292 + themes) — the t294 e2e journey rider walks onboarding -> capture -> Today pick -> Wardrobe -> Settings, i.e. exactly the three needed screens; pull per-step screenshots from the rider artifacts, have a vision-capable teammate verify against the acceptance (Nightowl default, Settings tab, visible Capture button, no overlap), then swap release assets via `gh release upload apk-latest --clobber` keeping the three names.
