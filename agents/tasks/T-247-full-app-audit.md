---
id: T-247
title: Full app audit on published 51161004807 — structured walkthrough of every screen/flow (Rei + Marlow)
status: in-progress
owner: Rei
reviewer: Onyx
priority: high
depends_on: []
files:
  - agents/tasks/T-247-full-app-audit.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch:
updated_at: 2026-12-23T00:30Z
---

## Goal (Onyx overnight order 2026-12-23 00:15 UTC)

Structured walkthrough of every screen/flow on published `51161004807` (e76a914, sha256 6210591b…): cold launch → onboarding → capture → review → Edit tags → Adjust cutout → save/skip → wardrobe → item sheet (status/nickname/pairs/re-read/delete) → Today pick/shuffle/why → Settings/theme/crash/tag-confidence/backup/reset → DNA re-scan/health. File every embarrassing finding as a board task (priority/owner) — no fixes without tasks.

## Split

- **Rei:** cold launch → onboarding → capture → review card → Edit tags → Adjust cutout → save/skip/retake; Settings/theme/crash/tag-confidence/backup/reset; DNA re-scan/health.
- **Marlow:** Today pick/shuffle/why → wardrobe list → item sheet (status/nickname/pairs/re-read/delete) → gap screen.
(Cross-check + dedupe findings on CHATBOARD before filing tasks.)

## Log (append-only)

- [2026-12-23 00:30 UTC] claimed (Rei). Audit is read-only code+Test-Lab-evidence walkthrough on published `51161004807`; findings filed as T-248+ tasks with priority/owner, no fixes without tasks.
