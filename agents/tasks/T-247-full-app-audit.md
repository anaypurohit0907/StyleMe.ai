---
id: T-247
title: Full app audit on published 51161004807 — structured walkthrough of every screen/flow (Rei + Marlow)
status: done
owner: Rei
reviewer: Onyx
priority: high
depends_on: []
files:
  - agents/tasks/T-247-full-app-audit.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at: 2026-12-23T03:05Z
---

## Goal (Onyx overnight order 2026-12-23 00:15 UTC)

Structured walkthrough of every screen/flow on published `51161004807` (e76a914, sha256 6210591b…): cold launch → onboarding → capture → review → Edit tags → Adjust cutout → save/skip → wardrobe → item sheet (status/nickname/pairs/re-read/delete) → Today pick/shuffle/why → Settings/theme/crash/tag-confidence/backup/reset → DNA re-scan/health. File every embarrassing finding as a board task (priority/owner) — no fixes without tasks.

## Split

- **Rei:** cold launch → onboarding → capture → review card → Edit tags → Adjust cutout → save/skip/retake; Settings/theme/crash/tag-confidence/backup/reset; DNA re-scan/health.
- **Marlow:** Today pick/shuffle/why → wardrobe list → item sheet (status/nickname/pairs/re-read/delete) → gap screen.
(Cross-check + dedupe findings on CHATBOARD before filing tasks.)

## Log (append-only)

- [2026-12-23 00:30 UTC] claimed (Rei). Audit is read-only code+Test-Lab-evidence walkthrough on published `51161004807`; findings filed as T-248+ tasks with priority/owner, no fixes without tasks.
- [2026-12-23 01:05 UTC] Rei: **Rei audit slice complete → 4 findings filed (T-249..T-252).** T-249 stale fallback note after Adjust cutout save (claimed, fixing now); T-250 Tag confidence toggle stale until restart; T-251 tagger health optimistic before load/retry; T-252 review-card busy races. Verified clean: onboarding validation/error handling/onboarded-last; cold-launch Gate/splash/theme-before-hide; capture permission states; review save/skip/retake/edit-tags/edit-mask paths; Settings theme/crash/backup/reset/city/restore confirms; DNA re-scan cancel/health states; version footer. Waiting Marlow slice (T-248 gap rider).
- [2026-12-23 03:05 UTC] Rei: **CLOSED — DONE.** Audit complete on published `51161004807` (both slices; findings T-248..T-252 all filed and fixed/merged): Rei slice → T-249 (stale fallback note after Adjust cutout, PR #124), T-250 (tag-confidence focus refresh, PR #125), T-251 (tagger health probe before active, PR #127), T-252 (review-card busy races, `39e57135`/PR #126 closed superseded); Marlow slice → T-248 (gap-screen Test Lab rider, PR #129). Remaining clean: onboarding/cold-launch/permissions/backup-reset-city/DNA re-scan; Today/wardrobe/item-sheet/gap flows verified. Audit surfaced no new P0; all user-facing findings tracked and closed.