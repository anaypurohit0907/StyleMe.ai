---
id: T-350
title: F-W2 — warm-rain sandals at any temp + knit/jacket over shorts at 24° (rows 35, 56, 57, 82, 90)
status: backlog
owner:
priority: high
depends_on: [T-348]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T14:30Z
---

## Finding (Anay F-W2, verdicts-batch-11.json)

Rainy-day 24° rain: (a) sandals in rain at warm temps (35 white linen dress + tan sandals, 57 red chiffon dress + sandals + leather jacket, 90 sparse tee+shorts+sandals) — T-298 hot-rain softness lets sandals pass ≥24°; rain footwear rule must fire at ANY temp (sandals banned in rain regardless); (b) knit sweater + leather jacket over cotton shorts at 24° (56, 82) — warm-rain demotion for knit+jacket over shorts. Vesper gate on any new note.

## Gates

Unit tests (sandals 24° rain fail preferred; knit+leather jacket+shorts 24° rain demoted; hot dry sandals still clean; rain boots/closed clean); regen rows clear/least-bad; no casual/beach dry regressions; CI+arm64.
