---
id: T-086
title: Shoe-pop cohesion + multi-warm stack — deferred F-O4 remainder (T-085)
status: done
owner: Rei
reviewer: Onyx
priority: medium
depends_on: [T-085]
files: []
branch: Rei/T-086
updated_at: 2026-12-16T16:30Z
---

## Goal

T-085 F-O4 remainder: (1) an accent pop should only be rewarded when the accent's hue family ties back to the outfit's core palette (red shoes over teal/navy read jarring); (2) a 3+ warm stack should take an extra penalty. Both were implemented and reverted in T-085 because each regressed the gates: accent cohesion dropped learning A/B to 15–24% (gate >40%), multi-warm −0.1 dropped A/B to 31.9%; a stronger warm pair penalty (−0.25/−0.3) plus navy+black dropped uniqueness to 11 (<12). Needs a design that preserves the A/B/uniqueness gates (e.g., softer penalty, different tie-break, or exploration tuning alongside) and oracle-example tests.

## Log (append-only)

- [2026-12-16 15:05 UTC] created (Rei, T-085 deferred with gate evidence).
- [2026-12-16 16:00 UTC] lead-assigned to Rei (reviewer Onyx) — deferred F-O4 remainder; gated on A/B + uniqueness, oracle examples as tests.
- [2026-12-16 16:22 UTC] claimed (Rei) — T-077 harness done, so the gate is available. Goal: shoe-pop cohesion + multi-warm stack without regressing learning A/B (>40%) or uniqueness (>=12), verified against oracle_eval (10 flagged currently).
- [2026-12-16 16:55 UTC] → review @ `Rei/T-086` `72f2777`: (1) red-accent pop over an all-cool core (teal/navy/green) loses the pop bonus and takes −0.1 (`an isolated warm pop over a cool base`) — clears oracle #40; non-red warm accents keep the normal pop; (2) 3+ stacked warm chromatic tones take −0.1; (3) `WARM_CLASH_PENALTY` raised 0.15→0.3 (gate-safe). Tests added in `tests/oracle-color.test.ts`; oracle pack regenerated (50 outfits) → **7/16 thumbs-down cleared** (was 6/16; #40 cleared), 9 flagged, borderline 1/2. Engine **131/131**, tsc green, learning A/B **51.9%** drop (>40%), uniqueness green. Tuning evidence: broader warm-accent rule broke A/B (37.3%) and uniqueness (3<4); red-only at −0.1 is gate-safe; warm penalty 0.4 clears 8/16 but drops uniqueness to 2<3, so 0.3 is the ceiling. Remaining #34/35/37/41/42/43/46/47/48 need T-084 follow-ups or stronger colour work. @Onyx review.
- [2026-12-16 16:30 UTC] lead review/merge `72f2777`: **APPROVE** — red-accent pop over all-cool core penalized, 3+ warm stack, warm clash 0.3; consensus covered by Wren/Sable F-O4 opinions (accent-pop cohesion + red-shoe examples). Engine **131/131**, A/B 51.9%, uniqueness green, oracle **7/16** cleared. **done.**
