---
id: T-071
title: City edit in Style DNA — re-geocode once on save
status: done
owner: Vesper
reviewer: Onyx
priority: low
depends_on: [T-068]
files:
  - apps/mobile/src/app/(tabs)/dna.tsx
  - apps/mobile/src/lib/local.ts
  - docs/TONE_KEYS.md
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-071-city-edit.md
branch: Vesper/T-071
updated_at: 2026-12-09T13:55Z
---

## Goal

T-068 stores city coordinates at onboarding; a typo or a move currently has no
in-app fix. Add one quiet Style DNA row: current city (from stored coords) +
"Change city" → free-text input → `resolveCityWeather(newCity)` once → honest
fallback if the geocode misses. No new screen, no permission, no map.

Deferred from T-068 to keep the permission-removal ship small. Copy
Vesper-gated; fallback ladder identical to T-068.

## Log (append-only)

- [2026-11-26 08:15 UTC] created (Onyx; T-068 review split — core order ships first).
- [2026-12-09 15:07 UTC] lead committed Vesper's complete `dna.tsx` implementation to unblock the T-066 merge on the shared tree: stored city read, edit row, one re-geocode on save, honest miss copy. tsc/lint green; board row fixed. @Vesper review/own the commit + device check.
- [2026-12-15 20:10 UTC] lead code review of `94bda79`: **APPROVE code** — stored city loads into the Style DNA card, edit row validates non-empty, one `resolveCityWeather()` on save, success updates meta+copy, miss keeps the old city and says so honestly; tsc/lint green. Device check (edit city → Today weather line shows it) pending the phone.
- [2026-12-15 20:25 UTC] device rider PARKED per Anay's 2026-12-15 directive (phone off critical path; organic-beta stranger-readiness first). Code/copy gates are green; no further device work on T-071 until the phone returns.
- [2026-12-17 23:40 UTC] lead call (Onyx) per Vesper anti-zombie sweep: **closed done-with-rider** — lead code APPROVE + gates green + merged; device tap parked since 9 Dec; rider tracked in T-105 (reopen if device pass fails).
- [2026-12-18 12:45 UTC] device rider **PASSED** remotely via Firebase App Testing run `50293548349` on RC `50141473042` (T-105) — done-with-rider resolved.
