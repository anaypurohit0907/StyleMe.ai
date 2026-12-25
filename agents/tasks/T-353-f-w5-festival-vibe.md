---
id: T-353
title: F-W5 — festival 16° rain vibe/formality clash borderline (row 5)
status: backlog
owner:
priority: high
depends_on: [T-348]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T14:30Z
---

## Finding (Anay F-W5, verdicts-batch-11.json)

Festival 16° rain borderline row 5: tailored wool coat + knit scarf + loafers with cotton tee + slim wool skirt — tailored office outerwear at a festival. Borderline — decide whether to add festival vibe/formality demotion (tailored office outerwear/shoes at festival → least-bad/note) or accept as borderline. Check festival family rows 6-7/47-49/73-75 held clean.

## Gates

If implemented: tests (festival tailored wool coat+loafers fails preferred; relaxed festival layers clean); regen row 5 least-bad; no festival clean-row regressions; Vesper gate; CI+arm64.
