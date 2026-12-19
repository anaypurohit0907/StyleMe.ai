---
id: T-150
title: D17 accessory mass/statement level — cutout area × vibrancy × sheen proxy for statement vs quiet accessories
status: in-progress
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
updated_at: 2026-12-19T05:05Z
---

## Goal

P1 from `docs/PERCEPTION_DIMENSIONS.md` (D17): accessory mass/statement level — cutout area × vibrancy × sheen (T-112 colorimetry + T-115 silhouette + T-149 sheen if landed). Kills accessory-occasion leaks and pop-cohesion misses ("statement necklace" vs "quiet watch").

## Scope

- Compute on-device from existing accessory mask + continuous colorimetry; optional schema field; legacy no-op.
- Engine consumer: accessory-occasion compatibility and pop cohesion (coordinate with T-112 accent-pop scaling — no double count).
- If T-149 sheen not yet merged, use vibrancy-only proxy and document the deferred factor.

## Gates (hard)

- Consumer required; oracle/A-B/uniqueness/fuzz; CI/heavy remote only.
