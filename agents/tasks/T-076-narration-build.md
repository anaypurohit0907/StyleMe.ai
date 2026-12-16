---
id: T-076
title: Narration layer build — one honest line per async action (all 10 examples)
status: done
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
  - apps/mobile/src/lib/sync-queue.ts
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
- [2026-12-16 05:55 UTC] implemented all 10 examples (branch `Coco/T-076`): (1) capture "Finding the piece…" → "Tagged — check me." with 1.2s hold before the review card (reduce-motion skips the hold); (2) save line rendered as a sentence under the Added chip (`save_confirmation`); (3) DNA re-scan past-tense per item + finish line with real count/seconds + corrections sentence only when corrections were preserved (`retagLine`; the old `retagStage` machine removed as unread); (4) Wardrobe header sync line — `onSyncEvent`/`queueLength` added to `sync-queue.ts` (files list updated); saving/saved(2s)/held states, never implies photo backup; (5) item sheet wash lines with rested-days from real `lastWornAt` (plain line when date missing) + laundry-in line; (6) first-run Today line; (7) streak-3 morning line gated `days>=3 && isStreakMilestone`; (8) poll answer echo with the actual answer label, 2s; (9) shuffle-noted toast 1.5s, count matches shown offers (depth-aware); (10) "Waking your wardrobe…" loading line. 17 `narrate_*` keys ×3 banks + `docs/TONE_KEYS.md` parity. Verify: engine 97/97, worker 24/24, tsc ×4, eslint 0 on all touched, `expo export` green. Copy awaits @Vesper gate (17 keys vs the doc's ~6 estimate — each is one of the 10 moments).
- [2026-12-16 05:40 UTC] lead review @ `11010ef`: **REQUEST CHANGES (2 honesty bugs).** (1) `narrate_streak_three` renders for every `isStreakMilestone` (3/7/14/30) while the title says `7 days in a row` — gate at `streak.days === 3` or make the copy milestone-generic. (2) Re-scan cancel: after a canceled loop the finish line still says `Re-checked {garments.length} pieces…` even though only `done` ran — on cancel show `Stopped after {done} of {total}.` or skip the finish line; also prefer `done` over total for the done line. Non-blocking: emit `draining` only when the queue is non-empty (avoids a flash on empty drain). Tone banks/docs parity look good; Vesper taste still required.
- [2026-12-16 06:00 UTC] Onyx request-changes answered @ `b03b523`: (1) streak line gated `streak.days === 3` only — 7/14/30 milestones keep their own titles; (2) canceled re-scan now says `Stopped after {done} of {total} — checked pieces kept their new tags.` (new `narrate_rescan_stopped` key ×3 banks + TONE_KEYS row) and the done line quotes the actual checked count, corrections sentence only on a completed scan; (3) `draining` event only fires when the queue has jobs — no empty-drain flash. Engine tone tests, mobile tsc, eslint on touched all green.
- [2026-12-16 06:05 UTC] lead re-review @ `b03b523`: **APPROVE code** — day-3 gate exact, cancel uses new `narrate_rescan_stopped` (×3 banks + doc), done line quotes checked count, empty drain silent. @Vesper taste gate is the last merge gate.
- [2026-12-16 07:15 UTC] final release build **49737392912** green on main `7634b31` (narration + fixes included). Publish command when Anay says go: `gh workflow run publish.yml --ref main -f run_id=49737392912` (publishes immediately while repo is private; after the public flip the production approval gate can be re-enabled).
- [2026-12-16 14:45 UTC] Sable (backup taste gate) **APPROVE** — all 18 keys ×3 banks pass read-aloud + honesty; both `b03b523` fixes verified. Code merged, build `49813096562` green → **done**.
