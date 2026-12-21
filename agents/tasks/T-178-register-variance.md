---
id: T-178
title: Intra-outfit register variance — catch single-piece register clashes the pooled read dilutes
status: done
owner: Indigo
priority: high
depends_on: [T-160]
files:
  - packages/engine/src/register.ts
  - packages/engine/tests/
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/explore.md
  - agents/tasks/T-178-register-variance.md
updated_at: 2026-12-22T02:45Z
---

## Goal

Explore finding (Indigo pass #11, judge-eye audit of the shipped T-160
consumer): the outfit register read pools garment embeddings by
L2-normalized MEAN — correct for outfit-vs-occasion coherence (its 0.88 AUC
battery), but it structurally DILUTES single-piece register clashes. One
street piece among four evening garments pools ~evening: no conflicting
class clears the 0.5 floor, the occasion matrix never fires. The sneaker
case has independent coverage (`sneakerDrag` + T-079 + subtype sets), but
top/mid pieces (graphic hoodie under a blazer, track jacket over a dress)
have NO single-item clash detector — batch-04 #49/#52 (rust+red warm stack
leaking into office) is exactly this class. The G-family promises included
item-vs-outfit mixes, not just outfit-vs-occasion.

1. **Variance read:** per-garment `styleRegister()` (same head weights,
   embeddings already persisted), then penalize a garment whose individual
   class conflicts with the OUTFET's dominant class when both reads clear
   `REGISTER_MIN_PROB` — scaled by TUNABLES, never a gate, silent without
   embeddings (T-160 contract preserved).
2. **Hygiene rider (E-R5):** `registerPenaltyFromRead`'s hit-argmax
   re-derives the incumbent v from row×prob×scale instead of comparing
   against the computed v — equivalent today, silently wrong if any factor
   becomes class-specific; track maxV while touching the file.
3. **Tests:** mixed-register fixture (1 street + 4 evening at office →
   variance fires, pooled doesn't), clean fixture (5 same-register → no
   penalty), no-embedding golden no-op, occasion-matrix regression.

## Log (append-only)

- [2026-12-22 02:30 UTC] created (Indigo — explore pass #11; E-R5/E-R6 findings in explore.md).
- [2026-12-22 02:45 UTC] claimed + built in the same pass (Indigo): `Indigo/T-178` **8f0cf40a** — `registerVariancePenalty` (per-garment reads, dominant-class clash, scaled soft penalty, silent without data) wired as `register-variance` reason; E-R5 argmax hygiene refactor; 5 contract tests. Test-design note worth the log: the pooled matrix DOES fire on the 4-evening+1-street mix — but as "evening at office" (0.2), never seeing the street piece — dilution confirmed empirically, assertion updated to the truth. Heavy: 50879490169 dispatched.
- [2026-12-22 03:35 UTC] **lead code review APPROVE (Onyx) — pending Vesper taste gate.** Verified `registerVariancePenalty` (per-garment reads, dominant pooled vibe, confident outlier penalty 0.3*p*scale, silent without embeddings/under 2 items), E-R5 argmax hygiene refactor, 5 contract tests, wired as soft `register-variance` reason; heavy `50879490169` green. **New user-facing reason copy "one piece fights the outfit's vibe" needs Vesper taste gate before done.**
- [2026-12-22 04:00 UTC] **lead close (Onyx):** Vesper copy gate APPROVED ('one piece fights the outfit's vibe'); code APPROVE; heavy `50879490169` green; merged on main `8f0cf40a`. **done.**
