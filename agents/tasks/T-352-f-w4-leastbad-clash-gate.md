---
id: T-352
title: F-W4 — least-bad pink+green clash 3rd occurrence (row 88; after regen #83, batch-10 #82)
status: backlog
owner:
priority: high
depends_on: [T-348]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T14:30Z
---

## Finding (Anay F-W4, verdicts-batch-11.json)

Batch-11 row 88 funeral 26° least-bad: pink floral chiffon blouse + green silk skirt — same loud pink+green clash; third occurrence after batch-09 #83 / batch-10 #82. T-343 documented irreducible single-candidate but Anay still thumbs-down: least-bad clash needs stronger/hard gate (e.g. stronger demotion weight or explicit hard-gate/marker so clash never reads coherent). Watch uniqueness.property.test.ts (least-bad pass only; T-319/T-325/T-336 history).

## Gates

Unit tests + regen row 88 least-bad flagged; uniqueness + fuzz green; Vesper gate if note changes; CI+arm64.
