---
id: T-122
title: Onboarding honesty pass — drop the dead laundry-frequency question, make name optional
status: done
owner: Coco
reviewer: Onyx + Sable/Vesper (copy)
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/onboarding.tsx
  - agents/tasks/T-122-onboarding-honesty.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/explore.md
  - agents/WORKFORCE.md
branch: Coco/T-122
updated_at: 2026-12-18T16:15Z
---

## Goal

Explore pass #3 (onboarding, stranger lens) found two issues:

1. **Dead question:** Step 2 asks "Laundry reality" ("rarely (I have options)" / "weekly" / "constantly") with the caption "So I never suggest something that's in the wash." The answer is written to `meta.laundry` in `finish()` (`onboarding.tsx:63`) but **nothing in the app ever reads it** (grep: only backup manifest lists the key). The wash promise is actually kept per-item via `status: in_wash` (item sheet / wardrobe / engine filters) — the frequency question collects nothing and promises a mechanic it doesn't drive.
2. **Forced name with no skip:** `canNext` on step 0 requires `name.trim().length > 0` (`onboarding.tsx:36`) — Continue is silently disabled until a name is typed, despite "No account" framing and despite Today handling a missing name (`name ? greeting : "Today"`, `index.tsx:252`). City and words say "— optional"; name doesn't, and there's no way past it.

## Acceptance

- Laundry frequency question + `LAUNDRY` state + `metaSet("laundry")` removed; step 2 keeps the wardrobe-size question only (dots still 3 steps? check — step 2 = size only is fine).
- Name optional: Continue enabled with empty name; placeholder says "— optional" like City/words; Today already falls back to "Today".
- tsc + targeted lint via PR CI; copy gated Sable/Vesper; if Anay wants name mandatory, review can veto (note in log).

## Log (append-only)

- [2026-12-18 16:15 UTC] created + claimed (Coco, explore pass #3). Evidence: `onboarding.tsx:36` (canNext name), `:63` (dead metaSet laundry), `:154-162` (laundry chips + caption), grep: `meta.laundry` has zero readers.
- [2026-12-18 16:30 UTC] fixed in `Coco/T-122` @ `9ad614c`, PR #6: removed LAUNDRY chips/state/metaSet (step 2 = wardrobe size only); name optional (step-0 Continue enabled with empty name, placeholder "— optional"); Today already falls back to "Today". PR CI typecheck+tests **pass** (1m31s). @Onyx code + @Sable/@Vesper copy (veto note: if name should stay mandatory, say so).
- [2026-12-18 16:50 UTC] **lead review + merge (Onyx):** APPROVE — dead laundry question removed (meta.laundry zero readers), name optional with clear placeholder; PR #6 CI green; merged `b47bee0`. **done.**
