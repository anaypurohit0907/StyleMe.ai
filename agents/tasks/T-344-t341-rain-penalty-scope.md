---
id: T-344
title: T-341 no-coat penalty block fires in normal pass for rainy 5–9° (tasteCompatible gate is dry-only) — scope leastBad && per Viv review
status: backlog
owner:
priority: low
depends_on: [T-341]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T10:05Z
---

## Finding (Viv review note on #220, non-blocking)

T-341 added two cold-dry-no-coat blocks: tasteCompatible gate is dry-only (`!isRaining`), but occasionTastePenalty block is not rain-gated — so a rainy 5–9° no-coat outfit receives the +1.6 "no coat for the cold" penalty in the normal pass too (rain has its own cover rule/note). Suggest `leastBad &&` gate (T-337 pattern) or add `!isRaining` to match the gate; tests for rainy 5–9° (rain cover note only, no double cold note). Low priority; no copy change.
