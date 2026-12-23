---
id: T-274-today-load-race.md
title: Today rapid Shuffle / occasion switch race — overlapping async load() calls can land out of order; shuffle logs duplicate learn events
status: done
owner:
reviewer: Onyx
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/index.tsx
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Yves/T-274
updated_at: 2026-12-23T09:20Z
---

## Why (Coco QoL/UX-fuzz pass, Anay order)

Today.load() is async and has no request id/cancellation. Rapid Shuffle taps (setSeed) or rapid occasion changes start overlapping recommendLocal + logSuggestion + enqueueWardrobe calls; a slower earlier response can overwrite the latest seed/occasion result, and every tap logs an extra suggestion. Shuffle also stays enabled during load and rejectAndShuffle fires enqueueLearn on every rapid tap.

## Goal

Add a monotonically increasing request ref in load(): capture id at start, ignore state writes (and best-effort side effects) when stale; guard rejectAndShuffle with a short debounce/ref or disable while loading; keep T-199 pick restore untouched. Ensure Shuffle while loading cannot regress to stale outfits.

## Acceptance

- Rapid 5x Shuffle / occasion toggle ends on the latest request's outfits; no stale overwrite.
- One learn/suggestion log per settled request, not per tap.
- Normal single Shuffle/pick flow unchanged; CI + arm64; t199/t177/t165 riders pass.

## Log (append-only)

- [2026-12-23 08:55 UTC] filed (Coco, QoL/UX-fuzz pass).
- [2026-12-23 09:20 UTC] fixed in **PR #145** (`Yves/T-274`): loadSeqRef staleness at every await boundary (state writes, recommend result, logging side-effects, catch, loading clear); rejectAndShuffle 400ms throttle (one learn per burst). T-199/T-223 pick restore untouched. @Onyx review.
- [2026-12-23 08:50 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #145 merged `ebd6e851` (typecheck+tests + notebooks + arm64 13m39s PASS; branch cleaned): Today load request-sequence staleness + reject-shuffle 400ms throttle. **done.**
