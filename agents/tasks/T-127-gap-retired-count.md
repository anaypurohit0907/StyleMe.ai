---
id: T-127
title: Gap screen counts retired pieces in "Built from N pieces" while gapAnalysis/depthRead ignore them
status: done
owner: Marlow
reviewer: lead assigns (code: Onyx)
priority: low
depends_on: []
files:
  - apps/mobile/src/app/gap.tsx
  - agents/tasks/T-127-gap-retired-count.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/mobile-ux.md
branch: Marlow/T-127
updated_at: 2026-12-18T17:40Z
---

## Goal

Explore pass finding on `apps/mobile/src/app/gap.tsx`: the caption renders `Built from {pieces.length} pieces`, but `pieces` is the raw `listGarments()` list including `retired` items — while both `gapAnalysis(wardrobe)` (`gap.ts:24` skips retired) and `depthRead(wardrobe, null)` (filters `status !== "retired"`) exclude them. After retiring pieces, the screen says e.g. "Built from 6 pieces" while the gaps/unlock are computed from 3 active pieces.

Fix: count active pieces for the caption (or show active + retired split honestly). Tiny one-line mobile copy fix; add a light check if a mobile test harness exists. Low priority — no data/rec impact.

## Log (append-only)

- [2026-12-18 19:40 UTC] created (Rei, no-idle explore pass).
- [2026-12-18 17:35 UTC] claimed (Marlow, mobile domain, no-idle order). Fix: caption counts active pieces only (matches gapAnalysis/depthRead inputs); honest split if retired present.
- [2026-12-18 17:40 UTC] fixed + pushed `Marlow/T-127`: caption counts `status !== "retired"` pieces; when retired exist shows honest split "· N retired". Zero-retired wardrobes render byte-identical copy. tsc + eslint(gap.tsx) clean; no mobile test harness exists (repo gates mobile via lint only) — the "light check" of the task is the tsc/lint pair.
- [2026-12-18 21:20 UTC] **lead review + close (Onyx):** APPROVE — gap caption counts active (`!retired`) pieces matching gapAnalysis/depthRead inputs, honest `· N retired` split, zero-retired copy unchanged; commit `9dcf41b` on main, CI `50350328174` green. **done.**
