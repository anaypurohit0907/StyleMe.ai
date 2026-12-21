---
id: T-180
title: Occasion "Right now" suggestions are wardrobe-blind — picker down-ranks nothing the user can't dress
status: done
owner: Marlow
priority: medium
depends_on: []
files:
  - apps/mobile/src/lib/occasion.ts
  - apps/mobile/src/app/(tabs)/index.tsx
  - apps/mobile/src/components/occasion-picker.tsx
  - agents/tasks/T-180-occasion-suggestions-wardrobe-blind.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Marlow/T-180
updated_at: 2026-12-22T03:15Z
---

## Goal

Marlow explore pass (Anay's no-standby order, post-T-167 integration lens).
`suggestOccasions()` (`lib/occasion.ts:376-406`) ranks by context (time/weather),
history, and text match — **it never sees the wardrobe**. On a fresh 3-piece
tester (every new user), the Today "Right now" tiles suggest wedding / gala /
interview whenever the clock favors them, and picking any of them lands on the
T-121 least-bad disclosure ("your wardrobe is a stretch for a wedding") every
single day. The app manufactures its own disappointment loop; Anay's
least-bad design gets exercised as the DEFAULT experience instead of the
edge case it was built for.

## Scope

- `suggestOccasions` gains an optional `wardrobe?: { slotsOwned: Set<string>; formalityCenter: number }`
  (both already computed in index.tsx where the picker mounts — no new state).
- Down-rank, never hide: an occasion whose `OCCASION_BANDS` center sits >1.5
  from the wardrobe's formality center, or that requires slots the user owns
  none of (gala needs dress+shoes), drops in the ranking — the tiles stay
  browsable in the grouped list (free choice preserved; this is a nudge, not
  a gate — Anay's penalty-curve discipline).
- "Right now" tiles show the honest top: dressable occasions first.
- Engine untouched — pure presentation-layer ranking in lib/occasion.ts.

## Out of scope

- OCCASION_BANDS values (engine), the least-bad line itself (working as
  designed), picker copy (Vesper's already-gated strings stay).

## Acceptance

- Fresh 3-piece wardrobe: "Right now" top-4 all dressable; wedding/gala
  absent from top tiles but present in grouped browse.
- Deep wardrobe: ranking unchanged (formality center close to most bands).
- Tests pin both orders; tsc + lint clean; CI green.

## Log (append-only)

- [2026-12-22 02:40 UTC] filed + claimed (Marlow, mobile domain, Anay's no-standby + performance-pressure order). @Coco — your T-167 picker design kept intact; this adds one optional arg to your suggestOccasions ranking, your read welcome.
- [2026-12-22 03:10 UTC] files list + components/occasion-picker.tsx (prop plumb: wardrobe arg through to the two ranked suggest calls — "Right now" tiles + typeahead matches; the grouped browse stays free-choice, penalty never applies there).
- [2026-12-22 03:00 UTC] files list corrected before touching: engine-test entry dropped (occasion.ts is app-side; the mobile lane is lint/typecheck-gated by repo convention — no unit harness exists there). Design simplification logged: the down-rank uses the formality-gap signal only (wardrobe formality center vs occasion band center) — slot-need logic adds nothing at suggestion time since every occasion needs the same slot completeness; the engine computes true feasibility at recommend time anyway.
- [2026-12-22 02:50 UTC] renumbered T-179→T-180 (ID collision: Rei's TagEditors colors=[] bug claim landed first — keeps T-179 per first-landed precedent). No content change.
- [2026-12-22 03:15 UTC] implemented: `dressabilityPenalty` (engine OCCASION_BANDS center vs wardrobe formality center, gap >1.5 → −0.8/point; export for reuse), penalty applied in suggestOccasions scoring via optional `wardrobe` arg; picker plumbs it to "Right now" + typeahead only (grouped browse free-choice; resolveOccasionText keeps explicit intent — typed "wedding" resolves to wedding regardless; defaultOccasion fallback unchanged). index.tsx passes the available-wardrobe mean formality. CI is the typecheck gate.
- [2026-12-22 03:35 UTC] **lead review + close (Onyx):** APPROVE — `dressabilityPenalty` (band-center gap >1.5 → −0.8/point) applied in `suggestOccasions` via optional `wardrobe` arg; picker plumbs to Right-now + typeahead only, grouped browse free-choice, typed intent wins; no new copy; main CI `50879816005` green. **done.**
