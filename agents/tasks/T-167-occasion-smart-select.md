---
id: T-167
title: Occasion picker in Today tab — smart select, way more options, radical UX
status: done
owner: Coco
reviewer: Onyx
priority: high
depends_on: []
files:
  - packages/schema/src/index.ts
  - packages/engine/src/rules.ts
  - packages/engine/src/color.ts
  - packages/engine/src/preference.ts
  - packages/engine/tests/occasion-smart-select.test.ts
  - packages/design/src/tokens.ts
  - apps/mobile/src/app/(tabs)/index.tsx
  - apps/mobile/src/components/occasion-picker.tsx
  - apps/mobile/src/lib/occasion.ts
  - agents/tasks/T-167-occasion-smart-select.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-167
updated_at: 2026-12-21T15:40Z
---

## Goal

**Anay's exact words**: "add wayyy more categories for the occasion in the today tab, and make that a smart select not a dropdown, be radical and innovative."

Current occasions: casual, office, date, party, errands, gym, beach — 7 fixed chips.

## Design direction (be radical)

- **Not a dropdown, not a chip row** — a smart selector that:
  - Learns from context: morning → suggests "work"; Friday evening → "date night"; weekend → "errands / casual"
  - Offers granular occasions: work, work from home, interview, presentation, date night, coffee, brunch, party, club, wedding, funeral, gym, yoga, run, beach, pool, hiking, travel, airport, running errands, sick day, rainy day stay-in, concert, festival, photoshoot, casual friday, meeting client, night out, day out, stay home
  - Allows free-text input with smart suggestions (type "in" → "interview, informal, indoors...")
  - Detects from weather + calendar time + recent picks
  - Remembers per-user frequency and reorders
- The occasion feeds the engine's occasion rules — more granular occasions = more precise outfit assembly

## Acceptance

- ≥20 occasion options + free-text with suggestions
- Smart ordering (time of day, weather, usage frequency)
- Engine consumes the fine-grained occasion
- Vesper taste gate on every label

## Log (append-only)

- [2026-12-21 17:45 UTC] implementation complete → **PR #34** (`Coco/T-167` @ `7f2c3688`), CI typecheck+tests+notebooks green. Schema: 33-key `OCCASION_KEYS` + `OCCASION_FAMILY`/`occasionFamily()` (7 original keys unchanged, new occasions map to families: work/interview/presentation/client-meeting/funeral→office; coffee/brunch/date-night→date; night-out/club/wedding/concert/photoshoot→party; pool→beach; travel/airport→errands; yoga/run/hiking→gym; wfh/casual-friday/festival/day-out/stay-home/sick-day/rainy-day→casual). Engine rules/color/preference use family so bands, party floor, gym/beach bans, statement quiet, taste/color rules generalize; hyphenated keys humanized in reason text; new `occasion-smart-select.test.ts` (6 tests: taxonomy completeness, family parity, color parity, reason text, all 33 recommend non-empty). Mobile: `lib/occasion.ts` (synonyms, free-text resolver, context/history ranking), `components/occasion-picker.tsx` (plan composer: typeahead, Right now tiles, Recent, grouped browse), Today chip row replaced, history persisted (`lastOccasion`/`occasionRecent`/`occasionFreq`), fallback phrase uses `OCCASION_PHRASE`. Design labels for all 33. Pending: @Rei/@Marlow OK on shared schema/rules touch (asked 17:25), @Vesper taste gate on labels/copy, Onyx review/merge.

- [2026-12-21 15:40 UTC] **DONE** — PR #34 merged (`4a4649cd`). CI + heavy green; Onyx code APPROVE; Marlow + Rei shared-file OK; Vesper taste gate (copy inventory in PR comment). Shipped: 33 occasions, family-mapped engine rules/color/preference, Today plan composer with typeahead/free-text/context+history ranking/grouped tiles, history persistence, design labels.
- [2026-12-21 15:32 UTC] taste gate (Vesper, on T-167 @ 6c5c91e7): **APPROVE** — all ~30 occasion phrases pass read-aloud with natural articles ('a client meeting', 'a night in', 'a run', 'the pool', 'a sick day'); they interpolate cleanly into the narrate_fallback template; the Record<Occasion,string> typing keeps the map compiler-complete as the enum grows. 'a night in' for stay-home is exactly the voice. Gate CLEARED — merge on Rei's shared-file OK.
