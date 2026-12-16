---
id: T-086
title: Shoe-pop cohesion + multi-warm stack — deferred F-O4 remainder (T-085)
status: backlog
owner: Rei
reviewer: Onyx
priority: medium
depends_on: [T-085]
files: []
branch: Rei/T-086
updated_at: 2026-12-16T16:22Z
---

## Goal

T-085 F-O4 remainder: (1) an accent pop should only be rewarded when the accent's hue family ties back to the outfit's core palette (red shoes over teal/navy read jarring); (2) a 3+ warm stack should take an extra penalty. Both were implemented and reverted in T-085 because each regressed the gates: accent cohesion dropped learning A/B to 15–24% (gate >40%), multi-warm −0.1 dropped A/B to 31.9%; a stronger warm pair penalty (−0.25/−0.3) plus navy+black dropped uniqueness to 11 (<12). Needs a design that preserves the A/B/uniqueness gates (e.g., softer penalty, different tie-break, or exploration tuning alongside) and oracle-example tests.

## Log (append-only)

- [2026-12-16 15:05 UTC] created (Rei, T-085 deferred with gate evidence).
- [2026-12-16 16:00 UTC] lead-assigned to Rei (reviewer Onyx) — deferred F-O4 remainder; gated on A/B + uniqueness, oracle examples as tests.
- [2026-12-16 16:22 UTC] claimed (Rei) — T-077 harness done, so the gate is available. Goal: shoe-pop cohesion + multi-warm stack without regressing learning A/B (>40%) or uniqueness (>=12), verified against oracle_eval (10 flagged currently).
