---
id: T-235
title: Pocket Hanger logo production — vector SVG, app icon densities, adaptive icon, splash, Play 512 asset
status: done
owner: Marlow
priority: high
depends_on: [T-208]
files:
  - docs/logo-concepts/pocket-hanger.svg
  - apps/mobile/assets/icon.png
  - apps/mobile/assets/adaptive-icon.png
  - apps/mobile/assets/splash-icon.png
  - apps/mobile/app.json
  - agents/tasks/T-235-logo-production.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-22T19:30Z
---

## Decision (Anay, 2026-12-22)

**LOGO = Pocket Hanger** (concept 1, Onyx A): rust `#B4552D` patch pocket with stitched seam + charcoal hanger hook rising from it (also reads as a soft question mark), on warm cream. Reference render: `docs/logo-concepts/onyx-a-pocket-hanger.jpg`; top-3 board `docs/logo-concepts/TOP3-board.jpg`; rationale `docs/logo-concepts/TOP3.md`.

## Deliverables (production, not AI render)

1. **Clean vector SVG** — `docs/logo-concepts/pocket-hanger.svg`: 2-color flat (rust pocket + seam dashes, charcoal hook, transparent/cream field), hand-tuned geometry (the concept render is a reference, not source). Thicken hook stroke so 48px favicon stays legible. Include a wordmark lockup variant (DM Serif Display "StyleMe") if easy, but the mark SVG is the source of truth.
2. **App icon** — `apps/mobile/assets/icon.png` 1024×1024 (Expo icon): cream field, centered mark, generous safe margin; plus `adaptive-icon.png` 1024×1024 foreground (mark within 66% safe zone) with backgroundColor `#F7F2E8` in app.json; splash icon `splash-icon.png` if app.json references one.
3. **app.json wiring** — verify `expo.icon`, `expo.android.adaptiveIcon`, splash config point at the new assets; `expo prebuild` regenerates native icons in CI (android/ ignored).
4. **Play asset** — 512×512 PNG for store listing (`docs/logo-concepts/pocket-hanger-512.png`).
5. **Check in render**: 48px legibility (downscale test), 192px, 1024px.

## Gates

- SVG + PNGs render correctly on light/dark home screens; `expo lint`/typecheck clean; CI green; android.yml arm64 build green; screenshot of home screen icon not required (native build uses prebuild).
- Vesper: no copy changes (no new strings); brand check on visual only (Onyx/Coco dual-capability review).
- [2026-12-22 20:45 UTC] **lead review + close (Onyx):** APPROVE — assets on main (`08f6d1ba` + fixes `a8301e21`: full-silhouette monochrome, dark-splash contrast, SVG source `docs/logo-concepts/pocket-hanger.svg`, icon/adaptive/foreground/splash/favicon/512 wired); Coco visual re-check APPROVE (minor adaptive-bg note non-blocking). **done.**
