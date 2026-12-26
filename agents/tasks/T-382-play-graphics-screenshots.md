---
id: T-382
title: Play graphic assets + screenshot shot list — feature graphic 1024x500, icon 512 verify, 6-screenshot phone plan
status: done
owner: Marlow
pull: https://github.com/anaypurohit0907/StyleMe.ai/pull/255
priority: high
depends_on: []
branch:
files:
  - docs/PLAY_STORE.md
  - docs/logo-concepts/
updated_at: 2026-12-26 09:38 UTC
---

## Ask (Anay decision 2026-12-26: Play Store listing on Dec 31)

- **Feature graphic 1024×500** — Pocket Hanger mark + "Your clothes, your rules." on `#F7F2E8` (per MARKETING §4); produce PNG in `docs/logo-concepts/` (e.g. `play-feature-graphic-1024x500.png`), no stock phones.
- **App icon 512×512** — verify `docs/logo-concepts/pocket-hanger-512.png` meets Play spec (32-bit PNG, ≤1MB) or export a compliant one.
- **Screenshots (6, phone):** exact shot list + which screen/state + caption overlay for Anay to capture on his phone from the live build (6 screens: Today picks, why-panel, capture/review card, adjust cutout, wardrobe grid, Style DNA). Note existing 3 release screenshots (`screenshot-today/capture/wardrobe.png` on apk-latest) for reuse if still accurate. Give Anay the 3-minute capture script.
- Add asset paths + shot list to `docs/PLAY_STORE.md`.

## Gates

Assets in repo with dimensions verified; shot list posted; docs-only PR; CI PASS.
- [2026-12-26 09:50 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #255 merged (docs+assets: 32-bit 512×512 icon, 1024×500 feature graphic, PLAY_STORE §7 asset table + 6-shot plan + capture script; T-385 Viv verify lane). **done.**
