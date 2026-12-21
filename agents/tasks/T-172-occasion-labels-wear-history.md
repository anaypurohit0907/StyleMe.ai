---
id: T-172
title: Item-sheet wear history shows raw occasion slugs after T-167 (work-from-home, date-night) — show labels
status: done
owner: Coco
priority: low
depends_on: [T-167]
files:
  - apps/mobile/src/app/item/[id].tsx
  - agents/tasks/T-172-occasion-labels-wear-history.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-172
updated_at: 2026-12-21T17:00Z
---

## Finding (explore pass #10)

T-167 expanded the occasion taxonomy to 33 fine-grained keys (`work-from-home`, `date-night`, `client-meeting`, …). Wear log rows persist the raw key and the item detail sheet renders `{w.occasion ?? "—"}` directly (`apps/mobile/src/app/item/[id].tsx:224`), so a user who logs a "Date night" or "Work from home" wear sees a hyphenated slug in wear history. T-167 had skipped this file to avoid T-165/T-162 overlap; T-165 is done and T-166 does not touch `item/[id].tsx`.

## Fix

Import `occasionLabel` from `@styleme/design` and render `w.occasion ? (occasionLabel[w.occasion] ?? w.occasion) : "—"` so old keys, new keys, and unknown legacy strings all render sensibly.

## Acceptance

- Wear history shows "Date night" / "Work from home" instead of raw slugs; legacy/unknown keys fall back to the stored string.
- Mobile tsc + lint clean; Vesper copy check (label reuse only, no new copy).

## Log

- [2026-12-21 17:00 UTC] fixed → **PR #39** (`Coco/T-172` @ `85c5ef0c`): `item/[id].tsx` renders `occasionLabel[w.occasion] ?? w.occasion` with `"—"` fallback; mobile tsc + eslint clean. Label reuse only (Vesper copy check trivial). Pending review/merge.
- [2026-12-21 20:15 UTC] **lead review + merge + close (Onyx):** APPROVE — item-sheet wear history renders `occasionLabel[w.occasion] ?? w.occasion` (raw fallback), label reuse only; PR #39 merged `7f5ae8be`; post-merge CI `50851241255` green. **done.**
