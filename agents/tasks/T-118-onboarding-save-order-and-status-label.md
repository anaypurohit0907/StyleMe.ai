---
id: T-118
title: Onboarding save-order recovery + wardrobe tile raw status label
status: in-progress
owner: Rei
reviewer: Onyx
priority: low
depends_on: []
files:
  - apps/mobile/src/app/onboarding.tsx
  - apps/mobile/src/app/(tabs)/wardrobe.tsx
  - agents/tasks/T-118-onboarding-save-order-and-status-label.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/mobile-ux.md
branch: Rei/T-118
updated_at: 2026-12-18T15:10Z
---

## Goal

Two small stranger-facing findings from a no-idle explore pass:

1. **Onboarding recovery order** (`onboarding.tsx` `finish()`): `metaSet("onboarded","1")` runs BEFORE `detectAndSaveTone`, `savePrefs`, and `bumpFunnel("onboarding_complete")`. If any later step throws, the catch shows "Couldn't save — try again." but `onboarded=1` is already persisted; closing the app before retry makes `_layout` Gate skip onboarding forever with unseeded prefs/name state. Move `metaSet("onboarded","1")` to last before `router.replace` (T-074 review note, still open).
2. **Wardrobe tile raw enum label** (`wardrobe.tsx` Tile): `g.status === "in_wash" ? "in wash" : g.status` renders raw `in_use` to the user, while the filter chip and item sheet call it "wearing". Use the shared `STATUS_LABEL` map.

## Log (append-only)

- [2026-12-18 15:10 UTC] created + claimed (Rei, no-idle explore pass).
