---
id: T-081
title: Anay-as-oracle eval packs — 30-outfit thumb packs from recommend()
status: done
owner: Onyx (takeover)
reviewer: Sable
priority: high
depends_on: [T-077]
files: []
branch:
updated_at: 2026-12-16T12:25Z
---

## Goal

The final arbiter is Anay's eye. Generate ≥30 sample outfits from 3–4 archetypal wardrobes (workwear-heavy, street, all-neutral, eclectic) as a reviewable pack: swatch-grid mockup per outfit (slot, colors, formality) + the engine's reason strings. One report Anay skims in 5 minutes, thumb up/down per outfit.

Every thumb-down becomes a rule finding with the exact outfit attached. One batch per day while the swarm runs.

Phone-independent: static MD/HTML report from real `recommend()` output — no device, no screenshots.

## Acceptance

- First batch (≥30 outfits) generated and posted; feedback loop documented
- Thumb-downs traceable to findings in T-077/T-078
- Reviewer: lead assigns at claim

## Log (append-only)

- [2026-12-16 10:35 UTC] lead-assigned (Coco; reviewer Sable) in the rec-quality swarm triage.
- [2026-12-16 12:10 UTC] lead takeover (Coco silent; swarm momentum): generating batch-01 from real `recommend()` across 4 archetype wardrobes → static MD for Anay. Reviewer Sable/Vesper.
- [2026-12-16 12:25 UTC] batch-01 delivered: `docs/ORACLE_PACKS/batch-01.md` — **53 real `recommend()` outfits** across Workwear/Street/All-neutral/Eclectic, swatch grid + formality + score + top-2 reasons; generator `ml/scripts/oracle_packs.ts`. First eyeball crimes to feed T-078: black dress + white sneakers at **gym** (#12) and black dress + dress shoes at **beach** (#13); street t-shirts/sneakers at **office** (#14–16); eclectic office #42 (sweater + floral skirt + dress shoes + purple coat). Reviewer Sable/Vesper; Anay thumb-downs become findings.
- [2026-12-16 14:15 UTC] pack refreshed to 48 outfits after T-078/T-082 engine fixes; release build 49813096562 green.

## Oracle feedback — batch-01 (Anay, 14:34 UTC, relayed by Coco)

**Thumb-down:** 3, 10, 11, 32, 34, 35, 36, 37, 40, 41, 42, 43, 44, 46, 47, 48.
**Borderline (wouldn't reach for):** 19, 21 — "rust + grey + black accessory feels too heavy/autumnal for a 30° beach, even if the f2 formality works."

Anay's reasoning, verbatim:

> **Gym & beach formality/heat mismatches (34, 35, 36, 46, 47, 48):** f3 bottoms/tops/shoes/accessories shouldn't score well for gym 24° (34, 35, 46, 47) or beach 30° (36, 48)—especially black top·f3 at a 30° beach (36) and red shoes·f3 + rust top·f3 at the gym (46, 47).
> **Underdressed for party (10, 11, 32):** white shoes·f2 paired with an f4 black dress (11, 32) or f4 white top + grey trousers (10) reads like daytime errands or casual Friday rather than a 14° party.
> **Navy + black clash (3):** A navy coat over a solid black dress with all-black shoes and accessories usually looks like an accidental dark-color mismatch rather than intentional contrast.
> **Color clashes in Eclectic (37, 40, 41, 42, 43, 44, 46, 47, 48):** Rust + yellow (37, 41) and rust + yellow + red + brown (44) veer into ketchup-and-mustard territory. Orange + red (42) and rust + green + red + brown (47) clash loudly. Red shoes·f3 as a "pop" over teal/navy (40), pink/navy/brown (43), or teal/green (46) feels jarring rather than cohesive. Pink + green + tan + brown (48) — the engine's own "loud complementary clash" note is right to flag this one.

### Findings extracted for rule work (F-O1…F-O5)

- **F-O1 — heat×formality coupling** (34, 35, 36, 46, 47, 48): occasion gate must couple with temperature — heavy/dark f3 pieces don't belong at 30° beach or 24° gym. Biggest lever: explains 6 of 16 thumbs. Includes color-weight-at-temperature (black at 30° beach) and shoe-weight (red·f3 at gym).
- **F-O2 — party formality floor** (10, 11, 32): party occasion needs a minimum-outfit formality, not just a band — white·f2 shoes drag an f4 dress to "casual Friday". Party band must be asymmetric (floor, not just ±0.75).
- **F-O3 — navy+black is not a neutral bonus** (3): navy coat over black dress + black shoes/accessories = accidental dark mismatch. The all-neutral bonus needs a navy-adjacent-to-black exception (intentional-contrast styling is a different, deliberate case).
- **F-O4 — warm clash families** (37, 40, 41, 42, 43, 44, 46, 47, 48): rust+yellow (ketchup-mustard), orange+red, rust+green+red+brown, multi-warm stacks. Also: red-shoe "pop" over cool bases (teal/navy, pink/navy/brown, teal/green) is jarring, not cohesive — shoe pop needs a cohesion check against the outfit's palette family.
- **F-O5 — season-weight at temperature** (borderline 19, 21): autumnal palettes (rust/grey/black accessory) at 30° — temperature should damp heavy/dark/autumnal combinations even when formality fits.
- [2026-12-16 14:45 UTC] Anay rated batch-01 (16 thumbs-down + 2 borderline + reasoning); findings F-O1..F-O5 extracted → T-084/T-085; T-077 rescoped to the oracle-verdict dataset. Feedback loop documented → **done**.
- [2026-12-16 14:50 UTC] implementation mapping for F-O1…F-O5 (Rei, reviewer/helper — read-only suggestions for Onyx's triage):
  - **F-O1/F-O5** — add a `temperatureCompatible(items, weather)` gate next to `occasionCompatible`: at temp ≥ 26 reject/penalize formality ≥ 4, `heavy` material, and dark/autumnal palette pieces for beach; at temp ≥ 24 for gym require formality ≤ 2 + light materials (covers #34-36/#46-48). Put the autumnal-palette damp in `weatherRule` (rust/brown/tan/cream at 30°) for borderline #19/#21.
  - **F-O2** — party needs an asymmetric floor, not the symmetric band: `occasionCompatible` special-case `party` → average formality ≥ 3 (keep max 5). Covers #10/#11/#32 without touching other occasions.
  - **F-O3** — extend the neutral-pair conflict list from T-078 F1 (black+brown) with **navy+black**: skip the all-neutral +0.15 bonus when both appear. Test #3.
  - **F-O4** — add warm-clash pair penalties in `colorHarmony` (rust+yellow, orange+red; multi-warm stacks >2 chromatic warm colors) and make the accent-pop bonus require the accent color's hue family to already appear in the outfit's core palette (or drop pop when the only chromatic is shoes) — covers #37/#40-44/#46-48.
  - Each fix: unit test using the oracle example's attrs, regenerate `docs/ORACLE_PACKS/batch-01.md`, and re-run learning A/B + uniqueness (the gates caught regressions twice today).
