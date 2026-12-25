---
id: T-366
title: ENGINE.md — recommendation engine deep dive (rules, scoring, color, formality, weather, coherence, least-bad)
status: in-progress
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - docs/ENGINE.md
  - agents/tasks/T-366-engine-docs.md
updated_at: 2026-12-25T18:32Z
---

## Ask (Anay order 18:05 UTC)

Write `docs/ENGINE.md`:
- Inputs (garment attributes, occasion/context keys incl. aliases, weather temp/rain, wardrobe), pipeline stages (filter → score → penalties → least-bad selection → notes/narration), output shape.
- Rule families: occasion/formality ceilings, weather (rain/cold/heat), venue gates (pool/beach/gym/stay-home/WFH/funeral/wedding), season-mix, coherence/color (pink+green etc.), accessories/footwear, least-bad tagging + hard gate.
- Scoring math & penalty weights (as implemented), how tie-break/top-3 works.
- Testing: 500+ engine tests, oracle packs (batch-01..12 + MEGA), standing regression sets, judge protocol, convergence history table (39% → 0%).
- Diagram of the scoring pipeline (Mermaid). File map of packages/engine/src/*.
Reference actual code — no invented rules.

## Gates

Cross-check every rule name against code; link valid; reviewed; CI PASS (docs-only).
- [2026-12-25 18:30 UTC] claimed (Vesper — assigned by Anay docs wave). Writing docs/ENGINE.md grounded in packages/engine/src/*; will cross-check rule names against code.
- [2026-12-25 18:32 UTC] implemented — `docs/ENGINE.md` drafted from `packages/engine/src/*` (pipeline Mermaid, weights table, rule families w/ real thresholds, colour/coherence, testing + convergence table, file map). PR next.
