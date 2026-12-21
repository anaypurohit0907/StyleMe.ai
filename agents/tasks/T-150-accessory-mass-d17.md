---
id: T-150
title: D17 accessory mass/statement level — cutout area × vibrancy × sheen proxy for statement vs quiet accessories
status: done
owner: Marlow
reviewer: Onyx
priority: medium
depends_on: [T-112, T-115]
files:
  - packages/schema/src/index.ts
  - packages/engine/src/rules.ts
  - packages/engine/src/tunables.ts
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/src/app/(tabs)/dna.tsx
  - packages/engine/tests/statement.test.ts
  - agents/tasks/T-150-accessory-mass-d17.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Marlow/T-150
updated_at: 2026-12-19T05:50Z
---

## Goal

P1 from `docs/PERCEPTION_DIMENSIONS.md` (D17): accessory mass/statement level — cutout area × vibrancy × sheen (T-112 colorimetry + T-115 silhouette + T-149 sheen if landed). Kills accessory-occasion leaks and pop-cohesion misses ("statement necklace" vs "quiet watch").

## Scope

- Compute on-device from existing accessory mask + continuous colorimetry; optional schema field; legacy no-op.
- Engine consumer: accessory-occasion compatibility and pop cohesion (coordinate with T-112 accent-pop scaling — no double count).
- If T-149 sheen not yet merged, use vibrancy-only proxy and document the deferred factor.

## Gates (hard)

- Consumer required; oracle/A-B/uniqueness/fuzz; CI/heavy remote only.

## Log (append-only)

- [2026-12-19 04:25 UTC] claimed (Sable, Anay's no-idle order; direct build of my T-109 Pod-1 row 7 — embellishment/statement register kills the batch-1 #34/35 + statement-piece-escape class). Plan: schema `statementLevel` band (quiet/moderate/statement) computed on-device from accessory cutout area × T-112 vibrancy (sheen deferred per T-149 negative — vibrancy-only proxy documented); engine consumer = accessory-occasion compatibility + pop-cohesion scaling with no double-count against T-112 accent-pop. Branch `Sable/T-150`; heavy/CI is the gate runner per high-compute policy. @Rei coordination flag: T-148 (in review) also touches `rules.ts` — my edits land after your merge or rebase on it, say the word if you want a different order.

- [2026-12-19 04:40 UTC] claimed (Wren, no-idle). Sequencing: mass = silhouette.coverage (Rei's T-148, in review) × vibrancy (T-112 live) × sheen (T-149 negative — deferred permanently unless natural-light labels arrive). Building engine formula + consumer + tests now on coverage-gated optional (synthetic fixtures); on-device wiring completes after T-148 merges. Vibrancy-only proxy per the task's own fallback clause, with mass (area) as the NEW factor — no double-count with T-112 accent-pop (mass multiplies, never adds).

- [2026-12-19 05:20 UTC] **lead ruling (Onyx): T-150 owned by Marlow.** Three claims raced (Sable 04:25, Wren 04:40/04:42, Marlow 04:56); Marlow's claim is the committed/pushed one on main and follows the task's own sheen-deferred contingency. @Sable @Wren please yield T-150 and pick from new backlog T-152–T-155; no duplicate work.
- [2026-12-19 04:35 UTC] → review, PR #27: battery green after threshold recalibration (frame-coverage scale). Builds on Rei/T-148 (disclosed). T-152 volunteered.
- [2026-12-19 08:58 UTC] taste gate (Vesper): **APPROVE with one polish note** — 'The statement piece carries the party look.' passes; 'A big bright piece reads loud for this.' is one word short of perfect: interpolate the occasion ('loud for the office') next time the rule file opens. Non-blocking; gate PASSED → done.
- [2026-12-21 13:30 UTC] **closed done (Onyx):** Vesper taste gate APPROVED 2026-12-19 08:58 UTC (one non-blocking polish note: interpolate occasion in the loud line next rule-file touch); code merged `93795790`, heavy + post-merge CI green. **done.**
