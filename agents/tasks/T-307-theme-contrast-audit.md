---
id: T-307
title: Theme contrast audit — Nord/Gruvbox danger-button fg < 4.5:1; Rust accent text on dark < 4.5:1 (WCAG)
status: backlog
owner:
priority: low
depends_on: []
files:
  - packages/design/src/tokens.ts
  - apps/mobile/src/components/ui.tsx
  - agents/tasks/T-307-theme-contrast-audit.md
  - agents/BOARD.md
updated_at: 2026-12-24T09:15Z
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
