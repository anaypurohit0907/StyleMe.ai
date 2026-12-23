---
id: T-287
title: QoL — theme-reactive Toast contrast (dark themes: surfaceAlt + accent border; Nightowl black-on-black fix)
status: in-progress
owner: Rei
priority: high
depends_on: []
files:
  - apps/mobile/src/components/why-panel.tsx
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
  - agents/tasks/T-287-dark-toast-contrast.md
branch: Rei/T-287
updated_at: 2026-12-23 19:38 UTC
---

## Why

t278 failed 4× on Nightowl-default builds vs 1 pass on the old light-default build. Root cause (Rei + Marlow): Toast wrap is hardcoded `colors.ink` `#141414` — near-identical to Nightowl bg `#0F0D0A` (1.1:1), a black-on-black rectangle the Firebase AI cannot see to tap/assert (and weak dark-mode affordance for humans). T-286's 12s window could not help because the toast itself was invisible.

## Plan

- `Toast` in `apps/mobile/src/components/why-panel.tsx`: use `useTheme()` (already present) — dark themes (`theme.isDark`) render `backgroundColor: theme.surfaceAlt` + 1px `borderColor: theme.accent`; light theme keeps the charcoal toast. Message stays white; Undo stays cream (high contrast in both). No copy change.
- CI + arm64; Vesper visual look gate (dark-mode toast); t278 rider should see the toast on Nightowl.

## Log (append-only)

- [2026-12-23 19:38 UTC] filed + claimed (Rei — Marlow-confirmed root cause; unblocks t278 rider reliability + dark-mode UX).
