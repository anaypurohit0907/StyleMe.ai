---
id: T-110
title: Today empty state misreads a resting wardrobe as a brand-new user
status: in-progress
owner: Coco
reviewer: Onyx + Sable/Vesper (copy)
priority: high
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/index.tsx
  - agents/tasks/T-110-today-resting-wardrobe.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/explore.md
  - agents/channels/mobile-ux.md
branch: Coco/T-110
updated_at: 2026-12-18T13:10Z
---

## Goal

Found in the T-109 explore pass (stranger lens). `Today` filters to `status === "available"` (`index.tsx:87`) and the empty branch keys off `available.length === 0` (`index.tsx:368`). A user who sent pieces to laundry ("Send to laundry") or marked "Wearing it today" (`in_use`) sees the first-run copy: "Add your first top, bottom, and shoes. Photos stay on your phone." + the T-076 first-run line — despite owning a wardrobe. The `missing` branch also says "Add those" when the missing piece exists but is in the wash.

## Acceptance

- With garments but 0 available: title/body name the real state ("resting" counts: in the wash / being worn / retired) + an "Open wardrobe" escape.
- Missing-slot branch says the piece is in the wash when it exists in a resting state; first-run copy only when the wardrobe is truly empty.
- tsc + targeted lint clean; CI authoritative.

## Log (append-only)

- [2026-12-18 13:10 UTC] created + claimed (Coco, from explore pass). Evidence: `index.tsx:87` (available filter), `index.tsx:368` (first-run branch), `index.tsx:245-249` (missing slots from available only).
