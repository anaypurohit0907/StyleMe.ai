---
id: T-324
title: F-T3 — professional-occasion fabric/shoe ceiling (batch-08 rows 43, 46)
status: done
owner: Rei
priority: high
depends_on: [T-321]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - agents/tasks/T-324-f-t3-professional-fabric-ceiling.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Rei/T-324
updated_at: 2026-12-24 15:55 UTC
---

## Finding (Anay F-T3, verdicts-batch-08.json)

- Row 43 presentation 22°: teal chiffon dress f3 relaxed + tan sandals f2 + tan canvas bag f2 → clean.
- Row 46 client-meeting 18°: cream knit sweater + blue linen trousers + white canvas sneakers + blue denim jacket + tan canvas bag → clean.
- Anay: occasion formality ceiling doesn't catch beach-y fabrics (chiffon/linen) and shoes/accessories (sandals, canvas sneakers, canvas bag, denim jacket) at professional contexts (presentation, client-meeting; check work/interview family).

## Ask

Add professional-context fabric/shoe ceiling for presentation/client-meeting (likely `occasionFamily` professional/work family — check mapping): beach-y fabrics (chiffon/linen/canvas), sandals, canvas sneakers, denim outerwear, canvas bags → fail clean preferred at presentation/client-meeting (route to least-bad + penalty/note, Vesper gate, e.g. "too casual for a client meeting" / "beach fabrics don't belong in a presentation"). Keep Tailored/work suits/blazers/loafers/heels clean; check interview/office regressions.

## Gates

Unit tests (rows 43/46 shapes fail preferred → least-bad; formal blazer/trousers/loafers clean); regen batch-08 rows clear/least-bad; no regression batch-06/batch-05; Vesper gate; CI+arm64.
- [2026-12-24 15:40 UTC] claimed (Rei — Onyx suggested lane). Plan: `professionalCasualMismatch` gate scoped to presentation/client-meeting (not work/interview: preserves Anay-rated regen-v2 work 24° row 61 pink chiffon dress clean): beachy body fabrics chiffon/linen/canvas, denim outerwear, canvas accessories, sandals/canvas shoes fail preferred; least-bad penalty + note "too casual for a presentation" / "too casual for a client meeting" (Vesper gate). Tests + regen rows 43/46 check; CI/arm64.
- [2026-12-24 16:10 UTC] implemented (Rei, branch `Rei/T-324`): new `professionalCasualMismatch(items, occasion)` in `rules.ts`, scoped to `presentation`/`client-meeting` (work/interview untouched so Anay-rated regen-v2 work 24° row 61 pink chiffon dress stays clean): body/dress fabrics chiffon/linen/canvas, denim outerwear, canvas accessories, sandals or canvas shoes fail preferred pool. `occasionTastePenalty` office block adds +1.8 and note **"too casual for a presentation"** / **"too casual for a client meeting"** in least-bad ranking. New `tests/t324-professional-fabric-ceiling.test.ts` (6 tests: row 43 shape, row 46 shape, formal blazer/trousers/heels clean, work/interview unaffected, each beach-y trigger, sparse least-bad note); targeted 38 PASS locally. **Regen check (temp batch-08, frozen restored):** 64 rows; rows 17-22/42-46 presentation/client-meeting now `· least-bad` (row 43/46 shapes least-bad; workwear rows 1-6 stay clean; no non-office contexts changed). **Copy gate @Vesper:** "too casual for a presentation" / "too casual for a client meeting". CI/arm64 verify.
- [2026-12-24 15:55 UTC] DONE (Rei): PR #194 merged `9f0eb680` (Onyx diff review + Vesper copy gate APPROVE + CI typecheck/tests/notebooks + arm64 PASS). Wave T-321.
