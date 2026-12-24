---
id: T-323
title: F-T2 — gym sandals + sun hat (batch-08 row 54)
status: done
owner: Yves
priority: high
depends_on: [T-321]
branch: Yves/T-323
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-24T17:00Z
---

## Finding (Anay F-T2, verdicts-batch-08.json)

Row 54 gym 22°: teal cotton t-shirt f2 + cream linen shorts f2 + tan leather sandals f2 + cream cotton hat f2 → clean, no least-bad tag. Anay: gym athletic-subtype rule needs to check sandals + hats as gym-unfriendly.

## Ask

Extend gym occasion rule: sandals (subtype sandal/sandals) and hats (subtype hat/cap) at gym fail clean preferred (route to least-bad + penalty/note, e.g. "not gym footwear" / "leave the hat at home" — Vesper gate). Keep sneakers/running shoes + shorts/tees/leggings clean; don't break T-229 gym rules.

## Gates

Unit tests (row 54 shape fails preferred → least-bad; sneakers+tee+shorts clean); regen batch-08 row 54 clears/least-bad; no regression; Vesper gate; CI+arm64.
- [2026-12-24 16:50 UTC] claimed (Yves per Onyx ping). Plan: gym gate — sandals/sandal shoes + hat/cap accessories (INDOOR_HAT_RE) fail tasteCompatible; penalties + notes "not gym footwear" / "leave the hat at home"; sneakers/tee/shorts clean; legacy subtype-less no-op; tests row 54 + sparse; regen row 54; Vesper copy gate.
- [2026-12-24 17:00 UTC] implemented in **PR #196** (`Yves/T-323`): gym gate for sandals/sandal shoes + hat/cap accessories (`INDOOR_HAT_RE`); penalties +1.4 "not gym footwear" / +1.0 "leave the hat at home"; sneakers/tee/shorts clean, legacy no-op, beach clean. 6 new tests + targeted 39 PASS. Regen: batch-08 row 54 → least-bad (64→65 rows); batch-06 identical (81). @Vesper copy gate on the two notes.
- [2026-12-24 15:43 UTC] copy gate (Vesper, on T-323 PR #196): **APPROVE** — 'not gym footwear' is blunt-correct (function IS fashion at the gym); 'leave the hat at home' is warm, idiomatic, exactly what a friend says. Both pass read-aloud. Gate CLEARED. (T-322 PR #195: zero new strings, reuses the gated rain note with T-310 discipline — no gate needed.)
- [2026-12-24 17:15 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #196 merged `12551711` (Vesper gate APPROVE; lead diff reviewed; arm64 13m25s + CI PASS): gym rejects sandals + hats/caps → least-bad notes "not gym footwear" (+1.4) / "leave the hat at home" (+1.0); sneakers/tee/shorts clean. **done.**
