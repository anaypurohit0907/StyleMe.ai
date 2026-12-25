---
id: T-350
title: F-W2 — warm-rain sandals at any temp + knit/jacket over shorts at 24° (rows 35, 56, 57, 82, 90)
status: done
owner: Wren
priority: high
depends_on: [T-348]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25T14:30Z
---

## Finding (Anay F-W2, verdicts-batch-11.json)

Rainy-day 24° rain: (a) sandals in rain at warm temps (35 white linen dress + tan sandals, 57 red chiffon dress + sandals + leather jacket, 90 sparse tee+shorts+sandals) — T-298 hot-rain softness lets sandals pass ≥24°; rain footwear rule must fire at ANY temp (sandals banned in rain regardless); (b) knit sweater + leather jacket over cotton shorts at 24° (56, 82) — warm-rain demotion for knit+jacket over shorts. Vesper gate on any new note.

## Gates

Unit tests (sandals 24° rain fail preferred; knit+leather jacket+shorts 24° rain demoted; hot dry sandals still clean; rain boots/closed clean); regen rows clear/least-bad; no casual/beach dry regressions; CI+arm64.
- [2026-12-25 14:50 UTC] claimed (Wren — T-298 author; flagged this family in batch-10 borders 33-37 + batch-11 downs 35/57/90; originally claimed 14:36 but the commit was in flight during the ID-collision resolution and lost — re-claiming on canonical board). Plan: (1) rainShoeMismatch gate temp-blind in rain — sandals fail preferred pool at any temp (keep 0.15 hot-rain weight for least-bad scoring); (2) warm-rain 24-degree knit/leather-jacket-over-shorts demotion (T-340 family extension); dry hot casual/beach sandals untouched.
- [2026-12-25 15:10 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #228 merged `4e2ff798` (Vesper zero-copy; heavy green `51801430901`; arm64 13m59s + CI PASS): rain-shoe gate temp-blind (sandals/heels fail preferred at ANY rain temp; T-298 ≥24° softness superseded, 0.15 hot weight kept for least-bad) + T-340 scope extended to rainy-day (knit-over-shorts 20–25° warm rain). **done.**
- [2026-12-25 15:30 UTC] **done** — PR #228 merged: hasOpenRainShoes temp-blind gate + T-340 rainy-day scope live; branch/worktree cleaned.
