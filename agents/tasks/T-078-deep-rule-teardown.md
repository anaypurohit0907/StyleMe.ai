---
id: T-078
title: Deep rule teardown — every scoring rule audited, fashion crimes hunted
status: backlog
owner: Marlow
reviewer: Rei
priority: critical
depends_on: [T-077]
files: []
branch:
updated_at:
---

## Goal

Line-by-line audit of every scoring rule in `packages/engine/src/` (`color.ts`, `rules.ts`, `candidates.ts`, `explore.ts`, `preference.ts`, `index.ts`): weight provenance, unit sanity, interaction effects, dead or contradictory rules.

Hunt the fashion crimes the current rules permit — formal shoes with gym shorts, footwear class vs formality mismatch, warm/cool clashes, black+brown, silhouette conflicts, accessory nonsense. The same-coat self-penalty class was found in T-021; find the rest.

Every finding: severity + exact file:line + proposed fix. Fixes land directly (with tests) or feed tasks.

## Acceptance

- Findings table in the task log; each finding fixed-with-test or fed as a task
- Fixes verified against the T-077 harness (no regression on recall, false-accept must drop)
- Phone-independent

## Log (append-only)

- [2026-12-16 10:35 UTC] lead-assigned (Marlow; reviewer Rei) in the rec-quality swarm triage.
