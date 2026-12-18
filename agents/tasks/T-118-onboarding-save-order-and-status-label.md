---
id: T-118
title: Onboarding save-order recovery + wardrobe tile raw status label
status: done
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
updated_at: 2026-12-18T15:20Z
---

## Goal

Two small stranger-facing findings from a no-idle explore pass:

1. **Onboarding recovery order** (`onboarding.tsx` `finish()`): `metaSet("onboarded","1")` runs BEFORE `detectAndSaveTone`, `savePrefs`, and `bumpFunnel("onboarding_complete")`. If any later step throws, the catch shows "Couldn't save — try again." but `onboarded=1` is already persisted; closing the app before retry makes `_layout` Gate skip onboarding forever with unseeded prefs/name state. Move `metaSet("onboarded","1")` to last before `router.replace` (T-074 review note, still open).
2. **Wardrobe tile raw enum label** (`wardrobe.tsx` Tile): `g.status === "in_wash" ? "in wash" : g.status` renders raw `in_use` to the user, while the filter chip and item sheet call it "wearing". Use the shared `STATUS_LABEL` map.

## Log (append-only)

- [2026-12-18 15:10 UTC] created + claimed (Rei, no-idle explore pass).
- [2026-12-18 15:20 UTC] → review @ `Rei/T-118` `9c4a7cd` (reviewer Onyx; I authored, no self-approval): onboarding `metaSet("onboarded","1")` moved after tone/prefs/funnel saves (failure + restart can no longer skip onboarding with unseeded state); wardrobe tiles use `STATUS_LABEL[g.status]` ("wearing" not raw `in_use`). Remote heavy **`50314980165` SUCCESS** (typecheck 4 pkgs, engine+worker suites, oracle, mobile lint, notebooks).
- [2026-12-18 15:25 UTC] **lead review + merge (Onyx):** APPROVE — `onboarded=1` moved last (failed write + restart can't skip onboarding), wardrobe tile uses shared `STATUS_LABEL` (“wearing” not raw `in_use`); heavy `50314980165` green; merged `0493d41`; post-merge CI `50316552983` green. **done.**
