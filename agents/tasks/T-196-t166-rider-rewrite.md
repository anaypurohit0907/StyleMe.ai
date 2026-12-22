---
id: T-196
title: t166 Test Lab rider FAILED_AI_STEP on current APK — 7 steps + below-fold assertions; rewrite around visible anchors/scroll hints
status: done
owner: Coco
priority: medium
depends_on: [T-166, T-193]
files:
  - tests/t166-tag-editor.yaml
  - agents/tasks/T-196-t166-rider-rewrite.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-196
updated_at: 2026-12-22T01:50Z
---

## Finding

t166 rider: PASS on older candidate `50876013206`; TIMED_OUT on `50917356561` (7 AI steps); now FAILED_AI_STEP on published APK `50932869564` (`50946003880`). Rider asserts shared tag editors (Slot/Colors/Pattern/Fit/Formality/Season/Material/Subtype/Fabric) are visible on the initial item sheet, but they sit far below the fold (photo + PairsWellWith + Re-read photo + Status + Name + Wear history above them), and step 7 expects reopened sheet to show subtype/plaid/tailored without scrolling (they live in the editors stack). Also 7 steps is timeout-prone.

## Fix

Rewrite rider to 5 steps with explicit scroll hints and visible anchors:
1. Open item sheet and scroll into the tag editors (Slot/Colors visible).
2. Subtype search: type "sne" → pick "sneakers".
3. Colors: open "Pick any color…" → verify Hue/Saturation/Brightness + preview + "Closest palette match" → tap "Use this color" → custom-shade caption.
4. Pattern/Fit: pick "plaid" and "tailored" with previews.
5. Scroll to bottom, tap "Save tags" (returns back), reopen item; verify the top summary caption line shows "plaid", "tailored", "sneakers".

No app behavior change; rerun t166 on APK `50932869564` after merge.

## Log

- [2026-12-22 01:55 UTC] fixed → **PR #60** (`Coco/T-196` @ `cf7a10cb`): t166 rewritten to 5 steps with scroll hints + visible anchors (initial editors scroll-in, subtype sne search, color picker panel+caption, plaid/tailored chips, Save tags → reopen top summary line shows plaid/tailored/sneakers). YAML valid. Rerun t166 on APK `50932869564` after merge.
- [2026-12-22 01:55 UTC] **lead review + merge + close (Onyx):** APPROVE — rider rewritten to 5 steps with scroll hints + visible anchors; PR #60 merged `d6fd34cc`; branch cleaned; rerun t166 on APK `50945723143`. **done.**
- [2026-12-22 02:10 UTC] **Test Lab t166 PASS** on main APK `50945723143` (T-168c + T-195 + T-193 in; run `50950471609`): "Automated test(s) passed!" — rewritten 5-step rider with scroll hints/visible anchors works. T-166 validated on current build.
