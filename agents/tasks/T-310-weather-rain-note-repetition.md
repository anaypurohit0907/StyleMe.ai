---
id: T-310
title: weatherRule rain notes repeat "rain" up to 4× in one reason sentence when stacked (no dedup)
status: done
owner: Yves
priority: low
depends_on: []
branch: Yves/T-310
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-24T13:35Z
---

## Finding (Viv post-wave copy audit, 2026-12-24)

The wave (T-298/T-299/T-305) tripled weatherRule's rain note fragments. `reasonSentence` (color.ts:191) joins all fragments comma-joined with no dedupe — unlike `occasionTastePenalty`, whose `pushNote` guards duplicates. Shoe notes can't double (one shoe slot), but this stack is reachable:

> "No cover for the rain, velvet and silk don't belong in the rain, shorts in the cold rain, canvas sneakers soak in the rain."

(silk top + shorts + canvas sneakers, rain, no outerwear — least-bad pool) — "rain" ×4 in one why-panel line. Common milder cases: "No cover for the rain, open shoes in rain." / "No cover for the rain, canvas sneakers soak in the rain." (×2 each).

## Ask

Copy-only, zero score change: express the rain context once. Options: drop the trailing "in the rain" from the later fragments ("open shoes", "canvas sneakers soak", "velvet and silk don't belong"), or add the `occasionTastePenalty`-style dedupe + a shared lead clause. Keep every fragment individually gate-able (Vesper voice gates each note). Unit-test the worst-case sentence shape.

## Gates

Engine tests (sentence shape at 2/3/4-fragment stacks); CI pair; penalties byte-identical (score invariants).
- [2026-12-24 13:20 UTC] claimed (Yves). Plan: drop trailing rain phrase from the three wave fragments ("open shoes", "velvet and silk don't belong", "canvas sneakers soak") + rain shorts variant → "shorts in the cold" (lead cover note always says "for the rain" when raining) so "rain" appears exactly once; zero score change; update affected test expectations + add t310 worst-case stack tests; @Vesper copy gate on the shortened fragments.
- [2026-12-24 13:35 UTC] implemented in **PR #184** (`Yves/T-310`): cover note always says "for the rain" when raining; secondary fragments shortened — "open shoes", "velvet and silk don't belong", "canvas sneakers soak", rain shorts → "shorts in the cold". "rain" appears exactly once in every weatherRule sentence; zero score change (oracle_batch06 regen rows identical to post-wave main). Tests: new `t310-rain-note-dedup.test.ts` (5) + updated t305/rain-shoe/cold-shorts = 98 targeted PASS. @Vesper copy gate on shortened fragments.
- [2026-12-24 10:02 UTC] copy gate (Vesper, on T-310 shortened notes): **APPROVE** — compact fragments read as rapid-fire fashion judgment ('Shorts in the cold, no cover for the rain, velvet and silk don't belong, canvas sneakers soak.' — a stylish friend's rejection cadence); run-on fixed; adjacency carries context. Polish: restore 'in rain' to 'open shoes' if it ever surfaces standalone. Gate CLEARED.
- [2026-12-24 14:00 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #184 merged (Vesper copy gate APPROVE; typecheck+tests+notebooks + arm64 15m54s PASS): weatherRule rain fragments shortened so "rain" appears once per sentence; zero score change; tests updated + t310 stack tests. **done.**
