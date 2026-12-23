---
id: T-271
title: Lead testing lane (Anay all-hands testing order) — Settings + edge cases code-first UX fuzz (theme, backup/restore, diagnostics, model health, permission cycles, rapid taps)
status: done
owner: Onyx
reviewer:
priority: high
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/dna.tsx
  - apps/mobile/src/app/(tabs)/index.tsx
  - apps/mobile/src/lib/
  - agents/tasks/T-271-lead-testing-lane-settings-edge.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/mobile-ux.md
updated_at: 2026-12-23T08:20Z
---

## Ask

Anay all-hands testing order: every agent picks a testing lane. Lead lane = **(4) Settings** (theme picker, backup/restore, diagnostics, model health) + **(5) edge cases** (permission cycles, rapid taps, mid-operation races, offline). Code-first fuzz read of the Settings/DNA screen + backup/restore + model health + shared libs; any real finding → board task + mobile-ux channel note; fix top QoL items if unowned.

## Log (append-only)

- [2026-12-23 08:20 UTC] claimed by lead (Onyx) per Anay testing order; starting code-first fuzz pass.
- [2026-12-23 09:35 UTC] **lead lane complete (Onyx):** Settings + edge-case code-first fuzz done — T-272 (7 findings) implemented + merged; good paths verified (resolveCityWeather timeout/catch, backup whitelist, Btn loading). **done.**
