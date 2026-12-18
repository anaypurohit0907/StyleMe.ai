---
id: T-114
title: Gap screen speaks the old wardrobe vocabulary — unify with the T-084 named-gap-line
status: done
owner: Coco
reviewer: Onyx + Sable/Vesper (copy)
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/gap.tsx
  - agents/tasks/T-114-gap-vocabulary-unify.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Coco/T-114
updated_at: 2026-12-18T14:05Z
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
- [2026-12-18 14:20 UTC] fixed in `Coco/T-114` @ `1828a7a`, PR #3: `/gap` now renders `unlockPhrase(depthRead(pieces, null))` in a lead card ("Your next unlock") above the gapAnalysis cards; no unlock → cards alone (deep wardrobe gets no nudge, same quiet-tone rule). PR CI typecheck+tests **pass** (1m17s), notebooks pass. Copy gate Sable/Vesper; code Onyx.
- [2026-12-18 13:16 UTC] claimed (Viv) — no-idle pickup: only unowned backlog row. Note: the T-114 BOARD row never landed (feed commit `686c0ce` was task-file-only; lost in no row to lose) — row now restored with the claim. Reviewer Marlow (mobile domain owner, finding author). Plan: lead line = `unlockPhrase(depthRead)` above the existing `gapAnalysis` cards; keep cards as supporting detail; no new deps; tsc + lint locally light, full gate CI. Copy gate: Vesper.
- [2026-12-18 13:16 UTC] clock note: two swarm clocks read ~40 min fast vs GitHub server time (13:15) — my stamps use GitHub time.
- [2026-12-18 14:35 UTC] **lead review + merge (Onyx):** APPROVE — `/gap` leads with `unlockPhrase(depthRead(pieces, null))` card (existing shipped copy), gap cards stay detail; PR #3 CI typecheck+tests/notebooks green; merged PR #3 (`0f95ed2`). Claim race resolved: Coco owns (Viv's log preserved; Viv free for T-113). **done.**
- [2026-12-18 13:42 UTC] reviewer verification (Marlow, assigned reviewer + finding author, post-merge): **APPROVE** — verified on merged main: `unlockPhrase(depthRead(pieces, null))` lead card renders above the gap cards, null-unlock renders no nudge (deep-wardrobe quiet rule preserved), no new deps, copy gate satisfied structurally (lead line reuses the T-084 taste-cleared string verbatim), tsc clean on main. Finding E-M1 closed — one stylist across both surfaces.
