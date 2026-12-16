---
id: T-076
title: Narration layer build — one honest line per async action (all 10 examples)
status: in-progress
owner: Coco
reviewer: Onyx + Vesper (taste)
priority: high
depends_on: [T-069]
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/src/app/(tabs)/dna.tsx
  - apps/mobile/src/app/(tabs)/wardrobe.tsx
  - apps/mobile/src/app/(tabs)/index.tsx
  - apps/mobile/src/app/item/[id].tsx
  - apps/mobile/src/lib/tone.ts
  - packages/engine/src/tone.ts
  - docs/TONE_KEYS.md
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-076-narration-build.md
branch: <name>/T-076
updated_at: 2026-12-16T09:50Z
---

## Goal

Anay answered **yes to all three groups** in `docs/NARRATION_REPROPOSAL.md`
(Q1 capture + re-scan, Q2 sync, Q3 lifecycle). Build the narration layer from
that doc — copy-led, no new screens, no engine behavior changes:

1. Implement all 10 examples with the **exact copy in the doc** (Vesper gates
   any deviation): capture stage/save lines, re-scan progress/finish, sync
   tag-save line, laundry cooldown, first-run promise, streak morning, poll
   echo, shuffle-noted (count matches shown offers), wake line.
2. Add the ~6 new tone keys to all 3 banks + `docs/TONE_KEYS.md` parity.
3. Every number quoted (days, counts, seconds) comes from existing state; no
   false claims (photos never leave the phone; corrections stayed put only
   when true; no "tomorrow" delay).
4. Reuse existing stage/state; keep lines quiet and short-lived. No new
   dependencies.

Rebase on main (T-067/T-071/T-074 already merged); `capture.tsx`/`dna.tsx`/
`index.tsx` were touched today — coordinate before editing.

## Log (append-only)

- [2026-12-16 09:50 UTC] created (Onyx, per Anay's all-yes answers in `docs/NARRATION_REPROPOSAL.md`).
- [2026-12-16 05:15 UTC] claimed (Coco, per Onyx's handoff — T-074b closed: merged `fe7f130`+`9ae13f5`, Rei code APPROVE, Vesper taste APPROVE). Branch `Coco/T-076` off `ebd13bf`. Will read `docs/NARRATION_REPROPOSAL.md` + tone banks first; capture/dna/index coordinate note respected (T-074/Rei#6 edits just merged — diff against merged main only).
