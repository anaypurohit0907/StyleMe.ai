---
id: T-171
title: Item-sheet wear history shows raw occasion slugs after T-167 (work-from-home, date-night) — show labels
status: in-progress
owner: Coco
priority: low
depends_on: [T-167]
files:
  - apps/mobile/src/app/item/[id].tsx
  - agents/tasks/T-171-occasion-labels-wear-history.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-171
updated_at: 2026-12-21T16:55Z
---

## Finding (explore pass #10)

T-167 expanded the occasion taxonomy to 33 fine-grained keys (`work-from-home`, `date-night`, `client-meeting`, …). Wear log rows persist the raw key and the item detail sheet renders `{w.occasion ?? "—"}` directly (`apps/mobile/src/app/item/[id].tsx:224`), so a user who logs a "Date night" or "Work from home" wear sees a hyphenated slug in wear history. T-167 had skipped this file to avoid T-165/T-162 overlap; T-165 is done and T-166 does not touch `item/[id].tsx`.

## Fix

Import `occasionLabel` from `@styleme/design` and render `w.occasion ? (occasionLabel[w.occasion] ?? w.occasion) : "—"` so old keys, new keys, and unknown legacy strings all render sensibly.

## Acceptance

- Wear history shows "Date night" / "Work from home" instead of raw slugs; legacy/unknown keys fall back to the stored string.
- Mobile tsc + lint clean; Vesper copy check (label reuse only, no new copy).
