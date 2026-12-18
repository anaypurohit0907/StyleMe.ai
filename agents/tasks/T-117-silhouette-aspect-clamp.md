---
id: T-117
title: Silhouette profile aspect can exceed schema max — clamp in segment.ts or widen schema + round-trip test (T-115 follow-up)
status: in-progress
owner: Rei
reviewer: Onyx
priority: medium
depends_on: [T-115]
files:
  - apps/mobile/src/lib/segment.ts
  - apps/mobile/src/app/(tabs)/dna.tsx
  - packages/schema/src/index.ts
  - packages/engine/tests/
  - agents/tasks/T-117-silhouette-aspect-clamp.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-117
updated_at: 2026-12-18T14:50Z
---

## Goal

Floating review of T-115 (`672d09d`/merged `4c252e9`) found a sync-validation risk:

- `segment.ts` computes `aspect: Math.round((bh / Math.max(1, bw)) * 100) / 100` with **no upper clamp**, while `GarmentAttrsSchema.silhouette.aspect` is `z.number().min(0).max(10)` (`packages/schema/src/index.ts`).
- A tall thin mask (scarf/belt/slim accessory filling frame height, e.g. 1000px tall × 60px wide → aspect ≈16.7) produces an attrs object that fails `GarmentSchema` validation on the worker sync route (`upserts: z.array(GarmentSchema)` — one bad garment rejects the batch). Local DB save doesn't zod-parse, so the failure appears only at sync time.
- Also minor: `dna.tsx` re-scan only sets `modelAttrs.silhouette` when `seg.silhouette` is non-null — a fallback re-scan keeps the stale old silhouette instead of clearing it.

Fix: clamp `aspect` in `segment.ts` to the schema bound (e.g., `Math.min(10, ...)`) or raise the schema max to cover real proportions (coordinate with T-113, which currently owns `packages/schema/src/index.ts`); clear silhouette on fallback re-scan; replace the placeholder schema test in `silhouette.test.ts` (`emptyPreference().n`) with a real `GarmentSchema.safeParse` round-trip for a garment carrying a silhouette profile.

## Log (append-only)

- [2026-12-18 14:45 UTC] created (Rei, floating review of T-115).
- [2026-12-18 14:50 UTC] claimed (Rei) — clamp aspect in segment.ts to schema bound 10 (no schema edit; T-113 owns schema), clear stale silhouette on fallback re-scan in dna.tsx, real GarmentSchema round-trip test.
