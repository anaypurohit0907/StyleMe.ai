---
id: T-265
title: Inter-item color contrast (ΔE) — measured fight-or-harmony distance (pod-4 #5)
status: done
owner: Vesper
reviewer: Onyx
priority: medium
depends_on: [T-112]
files:
  - packages/engine/src/color.ts
  - packages/engine/src/rules.ts
  - packages/engine/tests/colorimetry.test.ts
  - agents/tasks/T-178-interitem-delta-e.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Vesper/T-178
updated_at: 2026-12-24T05:55Z
---

## Goal

Pod-4 dimension #5 (docs/perception-pods/pod-4-colorimetry.md): inter-item
CIEDE2000 contrast as a measured "fight or harmony" distance. Today the
clash/complementary rules run on hue-angle bands only — the same hue at very
different values (black top + pastel yellow) reads as harmony to the hue rule
but fights to the eye, and near-identical pairs read as tonal layering only
when the hue FAMILY matches.

Classification/scaling only (T-103 constraint — no additive nudges):

1. `deltaE(colorA, colorB)` — CIEDE2000 on the palette anchors (Lab values
   derived from the PALETTE table's h/s/l), exported for tests.
2. Consumers in `colorHarmony` (continuous fields from T-112 where present,
   anchor fallback otherwise):
   a. **Complementary band widening:** the 150°-210° clash band keeps hue
      distance AND requires ΔE ≥ threshold when measured scores exist — a
      muted complementary pair (low ΔE) reads as deliberate, not clashing;
      scaling factor, not a new penalty.
   b. **Tonal-layering refinement:** same-family pairs with ΔE ≤ 12 count as
      true tonal layering; ΔE > 25 within a family reads as "same family,
      different depths" (still the existing bonus, different note).
3. Legacy no-op: no measured fields + anchor fallback = current behavior
   within ±0.01 (golden test).
4. Gates: batch-01/02/03 + sparse + A/B ≥40% + uniqueness floor + fuzz; CI/heavy remote only.

## Log (append-only)

- [2026-12-23 06:10 UTC] renumbered T-178→T-265 per Q-014 origin-first rule (my ΔE file collided with the earlier-shipped T-178 row; board row added). Code state: ΔE core merged on main long ago (cad8378e); the register-variance extension (8f0cf40a) and depth-note work await the lead's formal close.
- [2026-12-21 19:32 UTC] taste gate (Vesper, on T-178 extension @ 8f0cf40a): copy **APPROVE** — 'one piece fights the outfit's vibe' passes read-aloud (assembled: 'One piece fights the outfit's vibe.'); names the conflict concretely; 'vibe' is already house vocabulary (onboarding + millennial bank). Polish note, non-blocking: interpolate the outlier's subtype when available ('the sneakers fight the outfit's vibe') next time register.ts opens.
- [2026-12-24 05:55 UTC] RESURRECTED + PR'd — discovery: the ΔE core never merged (the ID shuffle orphaned the branch; main's color.ts has no deltaE). Rebased clean on current main, PR #166 open. The work that was 'in-progress' for two days is now actually finishing.
- [2026-12-24 07:35 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #166 merged (Sable domain review: CIEDE2000 verified term-by-term, 10/10 tests, classification-only + dormant-guarded, no changes requested; heavy `51523193266` GREEN; typecheck+tests + notebooks + arm64 15m24s PASS; branch cleaned): inter-item ΔE CIEDE2000 clash-demotion + depth note. Rides build after `51518676324`. **done.**
