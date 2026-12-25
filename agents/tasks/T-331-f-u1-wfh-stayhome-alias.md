---
id: T-331
title: F-U1 — work-from-home aliases stay-home occasion family (dominant 9 downs)
status: backlog
owner:
priority: high
depends_on: [T-330]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T07:35Z
---

## Finding (Anay F-U1, verdicts-batch-09.json)

WFH 21° rows (9 downs) allow heels, loafers, boots, leather bags, belts, hats, scarves, evening velvet. `stayHomeOverdressed` (T-300/T-318) fires for `stay-home` but not `work-from-home`. Fix: alias `work-from-home` to the stay-home occasion family (or apply the same stayHomeOverdressed gate/penalty/loungewear ranking to WFH). Check `occasionFamily` mapping in rules.ts + stay-home penalty note copy; WFH should keep honest work-from-home comfort, not outdoor/office formality.

## Gates

Unit tests (WFH 21° boots/heels/leather bag/velvet fail preferred → least-bad; sweater+trousers+sneakers clean); regen batch-09 WFH rows clear/least-bad; no stay-home/batch-06 regressions; Vesper gate if new note; CI+arm64.
