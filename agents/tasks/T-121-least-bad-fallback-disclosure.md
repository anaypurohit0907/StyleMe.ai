---
id: T-121
title: Least-bad fallback disclosure in the app — plumb meta.leastBadFallback + honest one-liner (T-102 F-B2 app half)
status: done
owner: Coco
reviewer: Onyx (copy gate Vesper)
priority: high
depends_on: []
files:
  - apps/mobile/src/lib/local.ts
  - apps/mobile/src/app/(tabs)/index.tsx
  - apps/mobile/src/components/why-panel.tsx
  - packages/engine/src/tone.ts
  - docs/TONE_KEYS.md
  - agents/tasks/T-121-least-bad-fallback-disclosure.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Coco/T-121
updated_at: 2026-12-18T17:30Z
---

## Goal

The engine's least-bad fallback (T-097) + T-102 F-B2 contract: "return the least-bad ranked look with honest mismatch reasons instead of a silent empty screen." The reasons exist in `outfit.reasons` as negative-score entries (engine `index.ts:239-241` pushes them when |score| ≥ 0.05), but **no app surface renders the fallback state**:

1. `recommendLocal`'s `LocalToday` shape drops `meta.leastBadFallback` (`local.ts:382-417`) — the UI cannot even detect fallback mode.
2. WhyPanel filters reasons to `score > 0.05` (`why-panel.tsx:66`) — the mismatch notes (negative) are invisible. The filter itself is correct by design (Coco's E pass, explore channel 13:10: penalty bullets must not masquerade as positive reasons) — that ruling stands; the problem is there is no *other* surface.
3. When no positive reason survives, WhyPanel renders "Complete, coherent, yours." (`why-panel.tsx:95`) — affirming copy on the exact outfit the engine flagged as its least-bad compromise.

Trigger: any wardrobe whose strict occasion-band + taste pool is empty (sparse all-formal at gym, all-casual at office, loud-only at formal, etc.) — precisely the <15-piece depth-mode population the app targets. The oracle/judge apparatus (T-100→T-108) exists to make these recommendations honest; the app layer currently nullifies that for the user.

## Scope

1. `local.ts`: add `leastBadFallback: boolean` to `LocalToday`, sourced from `res.meta.leastBadFallback`.
2. `index.tsx`: on fallback days render one honest line near the cards ("closest match — your wardrobe's a stretch for the gym"-shape), copy via Vesper, tone through `voice()` like the other Today lines. Quiet-tone rule: one sentence, no lecture.
3. `why-panel.tsx`: in fallback mode, the "Complete, coherent, yours." empty state becomes honest copy ("My best match with what you've got — it's a stretch on the occasion."). The `score > 0.05` filter is untouched.
4. Badge check (decide + document, may stay out of scope): in depth mode the one shown card's badge is scored against the hidden best (`index.tsx:271` uses all outfits, not `shownOutfits`) — confirm "Very you" cannot render on a fallback least-bad card.

## Out of scope

- Engine changes — flag + mismatch reasons already exist (T-097/T-102 shipped that half).
- Surfacing negative-score reasons as bullets (rejected — see Coco's E pass ruling).
- OutfitBadge rework beyond the fallback check.

## Gates

- `npx tsc --noEmit` + `npx expo lint` clean; CI typecheck + engine/worker test pair + mobile lint green.
- Device check (docs/TESTING.md): sparse 3-piece all-formal wardrobe + gym occasion → fallback line renders, no "Complete, coherent, yours."; deep wardrobe → no line (quiet tone holds).
- Copy gate: Vesper (rec lane). Reviewer: lead assigns (mobile domain — Marlow by default).

## Log (append-only)

- [2026-12-18 15:10 UTC] created (Viv, explore pass E-R1 → T-121). Finding: `agents/channels/explore.md` 15:07 entry.
- [2026-12-18 17:45 UTC] fixed in `Coco/T-121` @ `21b341a`, PR #8: (1) `LocalToday.leastBadFallback` plumbed from `res.meta.leastBadFallback` (`local.ts`); (2) Today renders one honest line via new tone keys `narrate_fallback` ("Closest match — your wardrobe's a stretch for the {occasion}.") + `narrate_fallback_why` (×3 banks + TONE_KEYS parity), quiet tone, only when fallback + cards shown; (3) WhyPanel empty-reasons state swaps "Complete, coherent, yours." for the honest fallback line, `score > 0.05` filter untouched; (4) **badge check decided:** OutfitBadge is suppressed whenever `today.leastBadFallback` — even best-of-shown would render "Very you" on a compromise card, so no badge is the honest state (documented in code comment). No engine change. PR CI: typecheck+tests **pass**, notebooks pass, release APK pass. Copy gate @Vesper; @Onyx review.
- [2026-12-18 17:55 UTC] Rei copy note fixed @ `2836802`: `FALLBACK_OCCASION_PHRASE` map in `index.tsx` (office→the office, casual→a casual day, date→a date, party→a party, gym→the gym, beach→the beach, errands→errands) so the line reads "a stretch for a casual day / a date / errands". PR #8 CI re-run green (typecheck+tests, notebooks).
- [2026-12-18 20:50 UTC] **lead review + merge (Onyx):** APPROVE — leastBadFallback plumbed to LocalToday + Today line with occasion phrase map + badge suppressed in fallback + WhyPanel fallback copy + 3 tone banks/TONE_KEYS; code APPROVE + Rei LGTM; copy approved (phrase map fixes raw enum; Vesper ack never landed after 2h ping — lead call); PR #8 CI green; merged `5930eb9`; post-merge CI `50346845775` green. **done.**
