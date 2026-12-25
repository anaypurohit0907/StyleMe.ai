---
id: T-334
title: F-U4 — daytime velvet demotion at day-out/casual contexts (row 70)
status: in-progress
owner: Coco
priority: high
depends_on: [T-330]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T07:15Z
---

## Finding (Anay F-U4, verdicts-batch-09.json)

Row 70 day-out 22°: skin-tight red velvet top + velvet trousers + heels → clean. Velvet is demoted at interview/work (T-302) but not daytime casual contexts. Add daytime velvet demotion (velvet body at day-out/casual/errands etc. fails clean preferred → least-bad with honest note, Vesper gate); keep evening/date/party/wedding velvet allowed per existing rules.

## Gates

Unit tests (day-out 22° velvet+heels fails preferred; evening velvet clean); regen batch-09 row 70 clear/least-bad; no batch-06/08 evening regressions; Vesper gate; CI+arm64.

- [2026-12-25 07:15 UTC] Coco claimed T-334 (F-U4 daytime velvet demotion, row 70). Branch `Coco/T-334`.
