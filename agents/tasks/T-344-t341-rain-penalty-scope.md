---
id: T-344
title: T-341 no-coat penalty block fires in normal pass for rainy 5–9° (tasteCompatible gate is dry-only) — scope leastBad && per Viv review
status: done
owner: Yves
priority: low
depends_on: [T-341]
branch: Yves/T-344
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T10:40Z
---

## Finding (Viv review note on #220, non-blocking)

T-341 added two cold-dry-no-coat blocks: tasteCompatible gate is dry-only (`!isRaining`), but occasionTastePenalty block is not rain-gated — so a rainy 5–9° no-coat outfit receives the +1.6 "no coat for the cold" penalty in the normal pass too (rain has its own cover rule/note). Suggest `leastBad &&` gate (T-337 pattern) or add `!isRaining` to match the gate; tests for rainy 5–9° (rain cover note only, no double cold note). Low priority; no copy change.
- [2026-12-25 10:25 UTC] claimed (Yves — my T-341 follow-up). Fix: occasionTastePenalty gains optional 5th param isRaining=false (formalityRule passes rc.context.weather.isRaining); T-341 cold note block becomes `leastBad && !isRaining` so rainy 5–9° gets rain cover note only, normal pass untouched; dry least-bad note preserved; tests.
- [2026-12-25 10:40 UTC] implemented in **PR #222** (`Yves/T-344`): optional 5th `isRaining` param + `leastBad && !isRaining` gate on T-341 cold note; formalityRule passes weather.isRaining; rainy normal/least-bad no cold note, dry least-bad note preserved. 2 new T-344 tests (t341 7 total) + t337/t340/weather-rule = 45 PASS; batch-09-regen identical.
- [2026-12-25 10:35 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #222 merged (Vesper zero-copy; Marlow+Viv APPROVE; lead diff reviewed; arm64 11m33s + CI PASS): threads weather.isRaining into occasionTastePenalty, gates T-341 no-coat penalty `leastBad && !isRaining`; rain note stays weatherRule-owned; 4-quadrant test pin. **done.**
