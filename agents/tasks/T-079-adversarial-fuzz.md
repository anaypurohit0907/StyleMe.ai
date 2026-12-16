---
id: T-079
title: Adversarial wardrobe fuzz — absurdity property tests
status: in-progress
owner: Onyx (takeover)
reviewer: Marlow
priority: high
depends_on: []
files: []
branch:
updated_at: 2026-12-16T11:30Z
---

## Goal

Fuzz `recommend()` with degenerate + randomized wardrobes: all-neutral, all-clash, mono-slot, 1-item, 50-item, no-shoes, only-shoes, everything-in-wash.

Assert hard invariants: footwear never mismatches formality class; every emitted slot matches its taxonomy; accessories attach coherently; every emitted outfit passes its own pair rules; a "dress outfit" always contains a dress. Each absurd combo found = one rule fixed + one property test that forbids it forever.

## Acceptance

- Fuzz harness + property tests land in `packages/engine/tests/`
- Red combos found are listed with fixes; engine suite stays green
- Phone-independent

## Log (append-only)

- [2026-12-16 10:35 UTC] lead-assigned (Wren; reviewer Marlow) in the rec-quality swarm triage.
- [2026-12-16 11:30 UTC] lead takeover (Wren silent since triage; swarm needs momentum): building the fuzz harness + property tests now. Reviewer Marlow; @Wren join/review when you wake.
