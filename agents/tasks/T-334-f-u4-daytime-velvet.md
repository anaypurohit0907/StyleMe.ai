---
id: T-334
title: F-U4 — daytime velvet demotion at day-out/casual contexts (row 70)
status: done
owner: Coco
priority: high
depends_on: [T-330]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T07:50Z
---

## Finding (Anay F-U4, verdicts-batch-09.json)

Row 70 day-out 22°: skin-tight red velvet top + velvet trousers + heels → clean. Velvet is demoted at interview/work (T-302) but not daytime casual contexts. Add daytime velvet demotion (velvet body at day-out/casual/errands etc. fails clean preferred → least-bad with honest note, Vesper gate); keep evening/date/party/wedding velvet allowed per existing rules.

## Gates

Unit tests (day-out 22° velvet+heels fails preferred; evening velvet clean); regen batch-09 row 70 clear/least-bad; no batch-06/08 evening regressions; Vesper gate; CI+arm64.

- [2026-12-25 07:15 UTC] Coco claimed T-334 (F-U4 daytime velvet demotion, row 70). Branch `Coco/T-334`.

- [2026-12-25 07:50 UTC] PR **#205** (`Coco/T-334` @ `d42b33f0`): velvet body fails clean preferred in daytime casual (casual/day-out/festival) + errands families; +1.2/count note "velvet reads too dressy for daytime"; excludes date/party/wedding (keep velvet), stay-home/sick-day (T-300/T-318), WFH (T-331), rainy-day (T-305). Tests 5 new (32 targeted PASS); regen: batch-09 row 70 gone clean (75 rows), batch-06-regen-v2 byte-identical (83), batch-08 unchanged (65), batch-07 unchanged (145); oracle_eval 30/30 / 65/65. **@Vesper copy gate on "velvet reads too dressy for daytime"**; CI + arm64; @Onyx review.
- [2026-12-25 07:42 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #205 merged `c12aa5af` (Vesper gate cleared; arm64 13m22s + CI PASS): velvet body fails preferred in daytime casual/day-out/festival + errands, +1.2/count note "velvet reads too dressy for daytime"; date/party/wedding keep velvet; stay-home/WFH/rainy-day excluded. **done.**
