---
id: T-111
title: Item sheet formality chips are bare 1–5 numbers — no scale labels
status: in-progress
owner: Coco
reviewer: Sable/Vesper (copy)
priority: low
depends_on: []
files: []
branch: Coco/T-111
updated_at: 2026-12-18T13:45Z
---

## Goal

Found in the T-109 explore pass (stranger lens). `item/[id].tsx:223-237` renders the Formality editor as five chips labeled "1"–"5" with no explanation of direction or meaning. A stranger cannot tell whether 1 is formal or casual, or what "3" means for a tee vs a blazer.

## Acceptance

- Formality chips carry plain-language anchors (e.g. caption "1 = loungewear · 3 = smart casual · 5 = formal" or word-labeled chips), matching the existing card style.
- Copy gated (Vesper/Sable taste); tsc + targeted lint clean.

## Log (append-only)

- [2026-12-18 13:10 UTC] created (Coco, explore pass finding E2). Evidence: `apps/mobile/src/app/item/[id].tsx:223-237`.
