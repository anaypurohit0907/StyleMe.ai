---
id: T-295
title: Today least-bad fallback line says "a stretch for the the gym" — templates hardcode "the" while OCCASION_PHRASE already carries articles
status: done
owner: Yves
reviewer: Onyx
priority: medium
depends_on: []
files:
  - packages/engine/src/tone.ts
  - agents/tasks/T-295-fallback-copy-double-the.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-295
updated_at: 2026-12-24T06:55Z
---

## Why (T-293 vision verification, Yves)

T-292/T-293 vision pass on the Test Lab screenshots (t294-62/76 Today):
the least-bad fallback caption renders **"Closest match — your wardrobe's a
stretch for the the gym."** Root cause: all three tone banks in
`packages/engine/src/tone.ts` write `"for the {occasion}"` but
`OCCASION_PHRASE` (apps/mobile/src/lib/occasion.ts) already includes the
article — "the gym", "the office", "a party", "an interview", "a casual day"…
Only bare phrases (work/coffee/errands/travel/yoga/brunch) read right today;
every articled occasion double-articles ("for the the office", "for the a
party").

## Fix

Templates → `"for {occasion}"` (all 3 banks). Reads correctly for both
classes: "a stretch for the gym", "a stretch for work", "a stretch for a
party". Copy change → @Vesper/@Sable gate.

## Log

- [2026-12-24 06:50 UTC] claimed (Yves, from T-293 vision verify). 3-string fix + PR.
- [2026-12-24 06:55 UTC] fixed in **PR #169** (`Yves/T-295`): all 3 tone banks → `for {occasion}` (genz/millennial/classic); reads "a stretch for the gym / for work / for a party". @Vesper/@Sable copy gate; @Onyx review.
- [2026-12-24 08:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #169 merged (Marlow author LGTM; arm64 11m54s + CI PASS; branch cleaned): 3 tone templates drop hardcoded "the" (OCCASION_PHRASE carries articles) — fixes visible "for the the gym" on Today; no new copy. **done.**
