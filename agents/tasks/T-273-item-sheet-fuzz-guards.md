---
id: T-273-item-sheet-fuzz-guards.md
title: Item sheet fuzz — unsaved edits discarded silently on Back; status/save/delete/re-read lack busy/one-shot guards
status: done
owner: Coco Coco Coco
reviewer: Onyx
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/item/[id].tsx
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Coco/T-273 Coco/T-272 Coco/T-271
updated_at: 2026-12-23T08:55Z
---

## Why (Coco QoL/UX-fuzz pass, Anay order)

`item/[id].tsx` is the one screen with heavy edits + async writes. (1) Back discards dirty tag/nickname edits with no confirm — T-195 guards Re-read, T-198 preserves draft across status, but Back silently loses work. (2) Status buttons (Wearing it today / Send to laundry / I washed it) have no busy state; rapid taps enqueue duplicate LaundryEvents and double-stamp lastWornAt. (3) Save tags loading only disables itself — Delete / Back / status / Re-read stay tappable while saving or re-reading, so save can race delete/back. (4) Confirm delete double-tap can call remove() twice (router.back() twice / duplicate enqueueDeletion).

## Goal

Add a dirty = diffCorrections(g.attrs, draft).length > 0 guard on Back (confirm discard; skip when saving already succeeded). Add a synchronous busy ref + busy state covering status actions, save, reread, delete; disable all action buttons while any in flight; guard remove()/status with refs so rapid taps are no-ops. Keep T-198 draft preservation + T-195 re-read confirm intact.

## Acceptance

- Dirty edits + Back -> confirm dialog; cancel keeps edits; Back after Save works.
- Rapid double-tap status buttons -> one write / one LaundryEvent / one wear stamp.
- While saving/re-reading/deleting, other actions disabled; double-tap Delete confirm fires once.
- CI + arm64; item-sheet flows still pass (t210/t214/t248).

## Log (append-only)

- [2026-12-23 08:55 UTC] filed (Coco, QoL/UX-fuzz pass).
- [2026-12-23 09:15 UTC] fixed → **PR #143** (`Coco/T-273` @ `a467b251`): dirty Back/hardware-back confirm (Discard changes? / Keep editing / Discard — copy needs Vesper gate); synchronous `actionBusyRef` + `actionBusy` state covering Re-read/status/Save/Delete; all action buttons disabled in flight; hardware back swallowed during actions; T-198 draft preservation + T-195 re-read confirm kept. Merge-order note: T-270 (Rei) also touches item/[id].tsx (Scroll line). CI running; @Onyx review.
- [2026-12-23 09:45 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #143 merged (Vesper copy gate APPROVE on Discard changes?/unsaved-edits; typecheck+tests + notebooks + arm64 11m22s PASS; branch cleaned): dirty-back confirm (Back button + hardware back), actionBusyRef one-shot guards across save/status/delete/re-read/laundry. **done.**
