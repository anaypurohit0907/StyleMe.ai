---
id: T-103
title: Batch-03 soft-taste edges — uniqueness-safe penalties (F-B3 deferred from T-102)
status: done
owner: Rei
reviewer: Onyx
priority: medium
depends_on: [T-102]
files:
  - packages/engine/src/rules.ts
  - packages/engine/src/color.ts
  - packages/engine/tests/
  - agents/tasks/T-103-batch03-soft-taste-edges.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Rei/T-103
updated_at: 2026-12-17T20:05Z
---

## Goal

Re-land the batch-03 F-B3 soft-taste edges **without breaking the uniqueness property gate**. T-102's first attempt (preferred-pool exclusions for errands cool-temp, teal+rust+tan/brown stack, plus a global 3.5 loud-pair penalty) dropped the 1000-user probe top-1 variety from ≥12 to 9 and failed CI; F-B3 was reverted to keep main green. F-B1 (hard bans in fallback) + F-B2 (least-bad markers/rubric) landed in T-102.

## Scope (uniqueness-safe tuning)

- Target edges: #10 dressy dress + white sneakers at errands 14°, #54 f4 dress + f4 shoes at cool errands, #35/#40 teal+rust+tan/brown stack, #65 teal+red at date, #43 autumnal shoes at 32° beach.
- Prefer small scoring nudges over pool exclusions; measure impact on `uniqueness.property.test.ts` via remote CI/heavy (`gh workflow run heavy.yml` or push CI) — **no local uniqueness sims** (AGENTS.md high-compute policy).
- Keep batch-01 16/16+2/2, batch-02 35/35+11/11, sparse 7/7, A/B ≥40%, uniqueness ≥12, fuzz green.

## Acceptance

- CI + heavy green with the uniqueness floor intact; oracle packs regenerated + oracle_eval holds; no descriptor hacks.
- [2026-12-17 20:00 UTC] claimed (Rei) — small additive penalties only (0.15–0.3 band), no preferred-pool exclusions / no hard bans; remote uniqueness/A-B via heavy.yml on branch.
- [2026-12-17 20:05 UTC] **negative result (Rei) — no uniqueness-safe additive penalty found in tested bands; stopping per task ceiling rule.** Remote heavy.yml evidence on `Rei/T-103`:
  - `e3d35d5` (0.2–0.3 additive nudges only, NO pool exclusions/hard bans — errands cool ceiling 0.25/0.25, sneakerDrag 0.3, beach autumnal shoes 0.25, teal+rust+tan/brown 0.2, date teal+red 0.2): heavy `50138310010` **FAIL** uniqueness day-40 spread `2 < 3`.
  - `5d091e8` (all nudges halved to 0.1–0.15): heavy `50138646736` **FAIL** probe top-1s `11 < 12`.
  - `1426d10` (drop color nudges; only errands 0.1/0.1/0.15 + beach 0.1): heavy `50139120491` **FAIL** probe top-1s `11 < 12`.
  Main is untouched (branch only). Conclusion: the uniqueness floor (12 probe top-1s / 3 day-40) has ~zero headroom for additive taste nudges on these edges — batch-03 #10/#43/#54/#35/#40/#65 stay accepted soft borderlines; the F-B2 least-bad marker + fallback-aware rubric already prevents them being read as engine failures. Revisit only alongside an exploration/diversity lever that raises uniqueness headroom. `Rei/T-103` branch deleted.
