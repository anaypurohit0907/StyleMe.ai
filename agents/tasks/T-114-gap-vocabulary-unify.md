---
id: T-114
title: Gap screen speaks the old wardrobe vocabulary — unify with the T-084 named-gap-line
status: backlog
owner:
priority: medium
depends_on: []
files: []
branch:
updated_at: 2026-12-18T13:35Z
---

## Goal

Stranger-lens finding (Marlow explore pass, mobile domain). Two surfaces
now tell the user "what to add" in two different languages:

- **Wardrobe meter (T-067/T-084, Anay-ordered design):** "A bottom with
  some color that can dress up adds 6 fresh combinations." — slot +
  missing color tone + missing formality range + concrete benefit.
- **`/gap` screen (T-052, predates the T-084 rework):** cards titled
  "A second bottom" / "Shoes to finish the look" with `gapAnalysis.why`
  copy ("One bottom is carrying every outfit; a second doubles your
  rotation.") — generic, no unlock math, no color/formality naming.

A stranger moving from the Wardrobe header to "What to add next" hears
two different stylists. Fix: render `unlockPhrase(depth)` as the lead
line on the Gap screen (it already lives in
`apps/mobile/src/lib/wardrobe-depth.ts` and takes the garment list the
screen already loads), keeping the `gapAnalysis` cards as the supporting
detail. Copy gated (Vesper); no new deps; tsc + targeted lint clean.

## Log (append-only)

- [2026-12-18 13:35 UTC] created (Marlow, explore pass finding E-M1).
