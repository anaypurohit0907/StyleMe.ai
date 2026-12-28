---
id: T-402
title: Data-safety precision — onboarding vibe/wardrobe-size is local-only (never transmitted); learn-event context scope
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - docs/PLAY_STORE.md
  - agents/BOARD.md
  - agents/tasks/T-402-data-safety-onboarding-local-only.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2026-12-28T19:59Z
---

## Why

Explore finding (T-022) during data-flow audit: `PLAY_STORE.md` §3 App-activity row listed "onboarding vibe/wardrobe-size" as collected/synced. Code + live D1 show onboarding is **local-only**: `ensureAuth(deviceId)`/`authenticate(deviceId)` never pass onboarding (api.ts L153-176, callers L218/239); live `users` onboarding/tone rows = 0. Also confirm learn-event scope: `WeatherContextSchema` has only tempC/isRaining (no city); D1 `learn_events` stores dedupe ids only (`0004` migration), prefs derived server-side.

## Change

§3 row: "Wardrobe attributes ..., learned preference state, learn events (suggested/picked outfit ids + occasion/mood/weather context), wear/laundry events, mask-correction data ...; onboarding vibe/wardrobe-size stays on-device only (never transmitted)".

## Verified

- Code lines above; D1 audit users 63 / onboarding 0 / tone 0 (T-400); no city field in learn-event context schema (T-402).
- Privacy policy unaffected (never claimed onboarding collected); weather statement holds (city only to Open-Meteo).

## Log

- 2026-12-28 20:05Z — claimed + fixed + done; CHATBOARD posted.
