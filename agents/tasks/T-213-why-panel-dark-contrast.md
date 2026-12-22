---
id: T-213
title: Why-panel text unreadable on dark background — black text on dark bg, barely readable
status: done
owner: Coco
priority: high
depends_on: []
files:
  - apps/mobile/src/components/why-panel.tsx
  - agents/tasks/T-211-why-panel-dark-contrast.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch:
updated_at:
---

## Goal

Anay's APK test: the "why we picked these" reason text renders as **black text on a dark background** — barely readable. A contrast/a11y bug in the why-panel component.

## Likely root cause

- The why-panel text uses a hardcoded color instead of the theme token (the T-031/T-032 dark-mode wave fixed most screens; the why-panel text inside the outfit card may have been missed)
- Check: the reason strings render inside the outfit Card component — look for hardcoded `#000` or a `colors.ink` token that doesn't have a dark-mode variant

## Acceptance

- Why-panel text readable in both light and dark mode (WCAG AA contrast)
- Test Lab screenshot verification in both schemes

## Log

- [2026-12-22 07:30 UTC] fixed → **PR #79** (`Coco/T-211` @ `a6eb93d0`): `OutfitBadge` + `WhyPanel` now use `useTheme()` tokens (`t.surfaceAlt`, `t.accentSoft`, `t.inkSoft`, `t.accent`, `t.ink`, `t.inkFaint`) instead of static `colors.*`; Toast keeps intentional dark pill + white text. ESLint clean; no copy changes.
- [2026-12-22 08:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #79 merged (arm64 16m23s; typecheck+tests PASS): why-panel/OutfitBadge now use `useTheme()` tokens (ink/inkFaint/accent/surfaceAlt/inkSoft/accentSoft), Toast dark pill intentional; no copy changes; branch cleaned. **done.**
