---
id: T-310
title: weatherRule rain notes repeat "rain" up to 4× in one reason sentence when stacked (no dedup)
status: backlog
owner:
priority: low
depends_on: []
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-24T12:50Z
---

## Finding (Viv post-wave copy audit, 2026-12-24)

The wave (T-298/T-299/T-305) tripled weatherRule's rain note fragments. `reasonSentence` (color.ts:191) joins all fragments comma-joined with no dedupe — unlike `occasionTastePenalty`, whose `pushNote` guards duplicates. Shoe notes can't double (one shoe slot), but this stack is reachable:

> "No cover for the rain, velvet and silk don't belong in the rain, shorts in the cold rain, canvas sneakers soak in the rain."

(silk top + shorts + canvas sneakers, rain, no outerwear — least-bad pool) — "rain" ×4 in one why-panel line. Common milder cases: "No cover for the rain, open shoes in rain." / "No cover for the rain, canvas sneakers soak in the rain." (×2 each).

## Ask

Copy-only, zero score change: express the rain context once. Options: drop the trailing "in the rain" from the later fragments ("open shoes", "canvas sneakers soak", "velvet and silk don't belong"), or add the `occasionTastePenalty`-style dedupe + a shared lead clause. Keep every fragment individually gate-able (Vesper voice gates each note). Unit-test the worst-case sentence shape.

## Gates

Engine tests (sentence shape at 2/3/4-fragment stacks); CI pair; penalties byte-identical (score invariants).
