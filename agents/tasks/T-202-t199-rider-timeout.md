---
id: T-202
title: T-202 (was T-201) t199 Today pick rider TIMED_OUT on T-199 APK — split combined capture steps into one-piece-per-step (6 steps)
status: done
owner: Coco
priority: medium
depends_on: [T-199, T-200]
files:
  - tests/t199-today-pick.yaml
  - agents/tasks/T-202-t199-rider-timeout.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-201
updated_at: 2026-12-22T04:35Z
---

## Finding

T-200 rider `tests/t199-today-pick.yaml` TIMED_OUT on green T-199 APK `50967062552` (`50971493766`): step 1 combined "capture two pieces" + step 2 "capture third + open Today" — multi-capture hints plus 3 ONNX captures exceeded App Testing AI timeout (no assertion failure; test never finished).

## Fix

Split captures into one piece per explicit step (like t165 which passes): 1) capture/save piece 1, 2) capture/save piece 2, 3) capture/save piece 3 + open Today, 4) tap "Wear this" → confirmation + "Picked", 5) tab away/back → persists, 6) Shuffle → confirmation remains. No app change; rerun on APK `50967062552`.
## Log

- [2026-12-22 04:40 UTC] revised per Onyx (trim ≤4 steps): step 1 captures 3 pieces with explicit cycle hints + opens Today; step 2 Wear this → "Logged it."/"First one's logged." + "Picked"; step 3 tab away/back persists; step 4 Shuffle keeps confirmation. **PR #68** updated (`Coco/T-201`).
- [2026-12-22 04:45 UTC] Renumbered T-201 → **T-202** per Q-014 first-on-board precedent (Viv's laundry T-201 at 04:23 UTC; rider task at 04:34 UTC). PR #68 branch `Coco/T-201` unchanged.
- [2026-12-22 04:50 UTC] **PR #68 merged (Onyx):** `0710160c` (4-step rider; merge conflict in this task file union-resolved); @Coco rerun t199 on APK `50967062552`.
- [2026-12-22 04:50 UTC] **PR #68 merged** (4-step rider, YAML valid, CI green); rerun t199 launched on APK `50967062552` → `50974861659`.
- [2026-12-22 05:15 UTC] t199 4-step v2 **FAILED_AI_STEP** (`50974861659`, ~3 min): fresh Test Lab device virtual camera returns the same simulated photo each capture → 3 captures all tag same Slot → Today stays "Need a few more pieces.", no outfit card. **v3 PR #70** (`Coco/T-202b` @ `8f85735d`): step 1 sets each captured piece's Slot via review-card "Edit tags" (piece 1 top, piece 2 bottom, piece 3 shoes) before "Add to wardrobe", then opens Today; steps 2-4 unchanged. YAML valid; rerun on APK `50967062552` after merge.
- [2026-12-22 05:15 UTC] **Test Lab t199 PASS** on APK `50967062552` (T-199 build; run `50977736951`): "Automated test(s) passed!" — v3 4-step rider (set Slots top/bottom/shoes via Edit tags → Today "Wear this" → "Logged it."/"First one's logged." + "Picked" → Wardrobe tab away/back persists → Shuffle keeps confirmation) validates T-199 pick persistence on device.
- [2026-12-22 05:35 UTC] **closed done (Onyx):** rider v3 (PR #70 `a02c0da2`) PASS on APK `50967062552` (`50977736951`) — 4-step rider sets Slots top/bottom/shoes via Edit tags → Wear this → Logged it./Picked → tab away/back persists → Shuffle keeps confirmation. **done.**
