---
id: T-307
title: Theme contrast audit — Nord/Gruvbox danger-button fg < 4.5:1; Rust accent text on dark < 4.5:1 (WCAG)
status: done
owner: Yves
priority: medium
branch: Yves/T-307
depends_on: []
files:
  - packages/design/src/tokens.ts
  - apps/mobile/src/components/ui.tsx
  - agents/tasks/T-307-theme-contrast-audit.md
  - agents/BOARD.md
updated_at: 2026-12-24T09:40Z
---

## Finding (Yves, T-293 theme-sweep vision pass + WCAG contrast computation on origin/main tokens.ts)

Computed WCAG 2.1 contrast ratios for all 8 themes (`packages/design/src/tokens.ts`). Body ink / inkSoft / accent-on-bg are healthy across the new themes (Catppuccin/Gruvbox/Nord ink ≥ 7.4, inkSoft ≥ 6.4, accent ≥ 5.0). Three real misses:

1. **Danger button (Reset what I've learned) uses `onAccent` on `bad` fill** (`ui.tsx` Btn: `fg = t.onAccent`, `bg = t.bad`):
   - **Nord:** `#2E3440` on `#BF616A` = **3.05:1** (fails 4.5; white would be 4.09 — still fails).
   - **Gruvbox:** `#282828` on `#FB4934` = **4.29:1** (marginal fail).
   - Other themes pass (light/rust 6.33, dark/nightowl 5.56, catppuccin 7.08).
2. **Rust theme accent as small text** (`t.accent` used as text in why-panel toggle, tag-summary formality, "Very you" label): `#B4552D` on surface `#1C1C1A` = **3.48:1** (on bg 3.85) — under 4.5 for small text. Light theme accent is 4.67/4.91 (pass).
3. Existing light theme `inkFaint` (`#9B968C` on `#FFFFFF`) = 2.94 — used for placeholders/inactive tab tint; likely intentional tertiary but note for the audit.

## Ask

Design/tokens owner (Coco/Onyx/Vesper): decide palette fix, e.g.:
- add `onBad` token (per-theme fg for danger fill) and/or nudge Nord bad lighter (`#D9858E` + `#2E3440` = 4.58) or darker with white (`#B34E58` + white = 5.06); Gruvbox bad `#FF5A47` + `#282828` = 4.78.
- Rust accent text: brighten rust accent in the dark rust theme (e.g. `#CC6A40` on surface 4.64, on bg 5.13) or use a separate `accentText` token for text-on-dark while keeping `#B4552D` for fills.

No copy changes. Verify with a contrast script + clean theme-sweep screenshots when FTL quota resets.
- [2026-12-24 09:30 UTC] claimed (Yves) + **additional critical finding**: Rust dark theme has `accentSoft: #F3E2D7` (light cream) → selected theme rows / occasion chips render `ink #F2F0EB` on cream = **1.11:1** (unreadable); rust accent text 3.48:1 on surface. Fix plan: add `onBad` token (danger fg; Nord 3.05/Gruvbox 4.29 → ≥4.5) + `ui.tsx` Btn danger uses `onBad`; rust `accent #D2754A` (surface 4.87/bg 5.39/surfaceAlt 4.61) + `accentSoft #382218` (ink 13.08, accent 4.53). No copy changes.
- [2026-12-24 09:40 UTC] fixed in **PR #179** (`Yves/T-307`): added `onBad` token (all 8 themes + 4 Surprise variants) + `ui.tsx` Btn danger uses `t.onBad`; fixed Rust `accentSoft #382218`/`accent #D2754A` + Surprise variants warm-dark/cool-dark/high-contrast accentSoft (were 1.06–1.26 ink contrast) and accents. Re-audit: ink/accentSoft ≥7.57, accent/surface ≥4.91, onBad/bad ≥4.69, ink/bg ≥9.25; design tsc clean. No copy changes.
- [2026-12-24 10:55 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #179 merged `8179e843` (Rei LGTM contrast verified; arm64 15m26s + CI PASS; branch cleaned): onBad token per theme + Btn danger uses it; Rust/Surprise accentSoft dark readable. **done.**
