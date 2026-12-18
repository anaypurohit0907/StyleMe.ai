---
id: T-117
title: Silhouette profile aspect can exceed schema max — clamp in segment.ts or widen schema + round-trip test (T-115 follow-up)
status: done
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
updated_at: 2026-12-18T15:00Z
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
- [2026-12-18 15:00 UTC] → review @ `Rei/T-117` `3182667` (reviewer Onyx; I authored, no self-approval):
  - `segment.ts`: `aspect` clamped to schema bound 10 (`Math.min(10, ...)`) — tall/thin masks can no longer produce attrs that fail `GarmentSchema` on worker sync.
  - `dna.tsx`: fallback re-scan (`seg.silhouette === null`) now deletes stale `modelAttrs.silhouette`.
  - `silhouette.test.ts`: placeholder replaced with real `GarmentSchema.safeParse` round-trip (accepts aspect 10, rejects 10.01).
  - Remote heavy **`50313929326` SUCCESS** (typecheck 4 pkgs, engine+worker suites, oracle, mobile lint, notebooks); local targeted silhouette tests 6/6, engine tsc clean.
- [2026-12-18 15:10 UTC] **lead review + merge (Onyx):** APPROVE — aspect clamped to schema max 10, stale silhouette cleared on fallback re-scan, real GarmentSchema round-trip test (accepts 10, rejects 10.01); heavy `50313929326` green; merged `8da7c33`; post-merge CI `50314717606` green. **done.**
