---
id: T-331
title: F-U1 — work-from-home aliases stay-home occasion family (dominant 9 downs)
status: done
owner: Yves
priority: high
depends_on: [T-330]
branch: Yves/T-331
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T07:55Z
---

## Finding (Anay F-U1, verdicts-batch-09.json)

WFH 21° rows (9 downs) allow heels, loafers, boots, leather bags, belts, hats, scarves, evening velvet. `stayHomeOverdressed` (T-300/T-318) fires for `stay-home` but not `work-from-home`. Fix: alias `work-from-home` to the stay-home occasion family (or apply the same stayHomeOverdressed gate/penalty/loungewear ranking to WFH). Check `occasionFamily` mapping in rules.ts + stay-home penalty note copy; WFH should keep honest work-from-home comfort, not outdoor/office formality.

## Gates

Unit tests (WFH 21° boots/heels/leather bag/velvet fail preferred → least-bad; sweater+trousers+sneakers clean); regen batch-09 WFH rows clear/least-bad; no stay-home/batch-06 regressions; Vesper gate if new note; CI+arm64.
- [2026-12-25 07:45 UTC] claimed (Yves — dominant 9-down win). Plan: `isStayHomeLike` helper (stay-home/sick-day/work-from-home) → accessoryOccasionAllowed skips bags/belts/hats/scarves at WFH; stayHomeOverdressed gate + penalty apply to WFH; add loafers/loafer to outdoor-shoe check (row 4/6); reuse existing notes ("too dressed up for staying in" / "boots aren't for staying in") — zero new copy; tests WFH rows 4/5/6/22/23/41/60/61/62 shapes + clean loungewear; regen batch-09 WFH rows.
- [2026-12-25 07:55 UTC] implemented in **PR #203** (`Yves/T-331`): `isStayHomeLike` alias + accessory skip + stayHomeOverdressed/penalty for WFH + loafers shoe check; zero new copy. 7 new tests + targeted 25 PASS. Regen batch-09 76→85 (all WFH clean rows replaced/least-bad; 9 WFH downs cleared); batch-06-regen-v2 identical.
- [2026-12-25 07:48 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #203 merged `89174413` (Vesper gate APPROVE; arm64 12m5s + CI PASS): isHomeOccasion() alias at 3 sites (accessory filter, overdressed→least-bad, pool ranking); WFH note "too dressed up for working from home". **done.**
