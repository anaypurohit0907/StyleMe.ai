---
id: T-227
title: t165 full rider fails on post-T-214/T-162 APKs (slow 3-capture flow) — trim to 3 steps / 2 captures using proven assertions
status: done
owner: Coco
priority: high
depends_on: [T-165, T-209, T-214]
files:
  - tests/t165-confirm-tags.yaml
  - agents/tasks/T-227-t165-rider-trim.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/t165f
updated_at: 2026-12-22T15:32Z
---

## Finding

t165 FAILED_AI_STEP on clean APK `51060443535` and post-T-222 `51070361827` (~8.5m), while all individual diagnostic riders passed on the same build: t165a Edit tags expands + Slot chip toggles `51081992068`; t165b edit Slot + Add to wardrobe save `51083486799`; t165c second capture Skip `51084961612`; t165d full editors scroll `51088580168`. A 3-capture diagnostic (`t165e`, `51092184341`) TIMED_OUT ~8m — with new models the 3-capture/6-step flow exceeds the App Testing window; not an app regression.

## Fix

Trim t165 to **3 steps / 2 captures**:
1. Capture → review card + Edit tags expanded editors (all sections) — no Capture failed.
2. Edit Slot + Formality inline → Add to wardrobe → camera returns progress advanced.
3. Second capture → Skip this piece → camera returns progress unchanged.
Verified **PASS** on APK `51060443535` (`51094507294`) via branch ref `Coco/t165f`; rerun on post-T-222 APK `51070361827` after merge.
- [2026-12-22 15:40 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #99 merged: t165 rider trimmed to 3 steps/2 captures (combine capture+Edit tags, inline Slot+Formality+save, second capture Skip) — 3-capture flow was timing out; test-only; branch cleaned. **done.**
