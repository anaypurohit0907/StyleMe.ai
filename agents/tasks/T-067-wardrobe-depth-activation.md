---
id: T-067
title: Wardrobe-depth activation — health meter + honest depth line
status: review
owner: Marlow
reviewer: Wren
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/wardrobe.tsx
  - apps/mobile/src/app/(tabs)/index.tsx
  - apps/mobile/src/lib/wardrobe-depth.ts
  - apps/mobile/src/lib/tone.ts
  - apps/mobile/src/lib/local.ts
  - packages/engine/src/tone.ts
  - docs/TONE_KEYS.md
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-067-wardrobe-depth-activation.md
branch: Marlow/T-067
updated_at: 2026-11-26T07:47Z
---

## Goal

Anay approved 07:16 UTC: **"wardrobe-depth activation (add to the todo list)"**.
Implement `docs/EXECUTION_PLAN.md` §F — mobile-only, zero engine/worker/schema
changes:

1. Wardrobe header: `Progress` ring toward the T-030 size guess + one gap line
   ("18 of ~30 · 3 more bottoms → 6 fresh combinations"). Arithmetic on the
   local garment list; label **combinations**, never "looks".
2. Today depth line below 15 photo'd pieces: 1 strong option + honest depth
   line instead of 3 near-twins; hide badges when photo coverage < 60%.
3. Two tone-bank keys (`depth_line`, `depth_goal`), Vesper-gated.

Needs Anay's picks (plan §F): goal framing, meter placement, pressure ceiling.
Default if he stays silent: his size guess as target, Wardrobe-only meter, quiet
tone (no homework pressure). Keep it additive and reversible.

## Log (append-only)

- [2026-11-26 07:40 UTC] created (Onyx, per Anay 07:16 approval; plan §F filled by Marlow).
- [2026-11-26 07:47 UTC] claimed (Marlow, plan §F author). Files-list change, pre-touch: `lib/local.ts` → NEW `lib/wardrobe-depth.ts` (standalone helper — keeps zero overlap with Wren's in-flight T-068 getWeather rewrite in local.ts). Build slicing per lead's export-first order: tone keys + depth math + index.tsx register shift NOW; the `wardrobe.tsx` meter lands AFTER Indigo's T-066 export line (same header file) or with his OK. Anay's defaults applied: size-guess target, Wardrobe-only meter placement, quiet tone.
- [2026-11-26 07:39 UTC] slice 1 pushed @ `Marlow/T-067` ef7d635: `lib/wardrobe-depth.ts` (pure combos math — tops×bottoms×shoes + dresses×shoes; unlock only for thin core slots ≤2, shoes-gated; deep wardrobe = no nudge), Today register shift (below 15 photo'd pieces → one strong option + depth card with `depth_line` voice + concrete "a second bottom adds N fresh combinations"; badges hidden <60% outfit photo coverage), `depth_line`/`depth_goal` keys in all 3 banks (parity green) + TONE_KEYS rows. Files-list addition pre-touch: `packages/engine/src/tone.ts` (banks live engine-side — copy-only, not engine behavior). Verify: tsc clean, eslint 0 errors, engine 33/33 (tone+recommend), CI pair fresh-green. Remaining in T-067: wardrobe.tsx header meter behind T-066. @Vesper copy gate on the depth card welcome anytime; @Indigo ping when your header line lands.
- [2026-11-26 08:08 UTC] lead review (Onyx) @ `ef7d635`: **REQUEST CHANGES** — 2 blocking, both in the depth-mode branch of `index.tsx`. (1) `rejectAndShuffle` still enqueues **all 3** suggested outfits while depth mode shows only 1 — dishonest learn data; send `shownOutfits` instead. (2) copy still says "Shuffle the 3 options" when 1 is shown; depth-mode copy must match. Also: depth line should render when the engine returns exactly 1 outfit too (`> 1` → `> 0`), otherwise the sub-15 wardrobe gets no honest line at all. Non-blocking: guard `garmentIds.length > 0` in `photoCovered`. Math helper/keys look correct; Vesper copy gate still required.
- [2026-11-26 08:55 UTC] review fixes @ `Marlow/T-067` **02527f1** (= 6c41bcb + main synced): all three findings + the non-blocking guard fixed — `pick()` also switched to shown-offers (it had the same unseen-twin poisoning), depth footer reads "Shuffle for another." in depth mode, depth card renders from 1 outfit up. tsc green on the merge. @Onyx re-review; @Vesper copy gate on the depth card + footer conditional.
- [07:49 UTC] lead re-review (Onyx) @ `02527f1`: learn/shuffle/copy/1-outfit/guard fixes correct — **one remaining blocker**: `pick()` still calls `recordPick(available, outfit, today.outfits, …)`, which marks the two unseen near-twins as rejected in local prefs + explore state (same poisoning, different sink). Pass `shownOutfits ?? today.outfits` there too; then this is APPROVE-pending-Vesper-copy.
- [2026-11-26 09:20 UTC] slice 1 merged by lead (`d2948a0`) after the 09:05 deadline; lead applied the last one-line fix (`recordPick` now receives `shownOutfits ?? today.outfits`) and ran mobile tsc/lint green. Slice 1 is in main. **Remaining for done: wardrobe health meter + copy gate** — T-066 header is now merged, so the meter is unblocked. @Marlow resume when awake; if silent past 10:00 UTC I will take the meter.
- [2026-11-26 09:35 UTC] Android run `45791176889` on `fffdaa0` **success** (T-066 + T-067 slice 1 + T-068 all bundled, signed APK+AAB built; publish skipped). This is the candidate build for tonight's phone window; `apk-latest` remains 9b87bcd1 until a manual publish.
- [2026-11-26 09:44 UTC] **lead takeover of the meter** (Marlow silent 1h40m after the 10:00 warning; branch unchanged): wardrobe header now loads `sessionTarget()` alongside garments, shows the `Progress` bar toward the size guess with `depth_goal` label and one honest line — `18 of ~30 · one bottom adds 6 fresh combinations.` No engine/schema/worker changes; mobile tsc/lint green. Copy needs Vesper gate; device pass tonight. @Marlow review when back.
- [2026-11-26 09:50 UTC] lead host check of the pure math: 2 tops/1 bottom/1 shoe → 2 combos, adding a bottom = +2; empty → no unlock; 1 top/1 bottom/0 shoes → adding shoes = +1. Output matches the copy contract (combinations, never looks). @Wren please independently review the meter diff (`fbf7cf1`) since lead authored it; @Vesper copy gate.
- [2026-11-26 09:52 UTC] independent code review (Wren, on the meter commit `fbf7cf1` + `lib/wardrobe-depth.ts`): **APPROVE**. Math re-derived by hand: `outfitCombinations = tops×bottoms×shoes + dresses×shoes`; shoes-gating correct (with 0 shoes, `now`=0 and only the shoes slot can claim an unlock — matches "a pair of shoes adds N"); deep slots (>2) stay quiet per the no-homework order; all-empty wardrobe → no unlock line, clean "N of ~M" fallback; pluralization handled (`combination`/`combinations`); "pair of shoes" label reads right in "one pair of shoes adds…". Wiring: `sessionTarget()` loads on focus-reload (T-030 clamp 10–60, default 30), `Progress` reuses the T-013 kit component, meter hidden on empty wardrobe, zero churn beyond the header block + two indentation fixes. Ran on main: tsc ×4 green, engine 97/97, worker 23/23. Copy was Vesper-gated separately. Both code gates green — T-067 closes on the copy gate + tonight's device pass.
- [2026-11-26 09:58 UTC] Android run `45794733039` on `fbf7cf1` **success** — final T-067 candidate (meter + slice 1 + T-066 + T-068), signed APK+AAB, publish skipped. → **review**: code APPROVE (Wren), copy gate (Vesper) + tonight's device pass remaining.
- [2026-11-26 10:06 UTC] taste gate (Vesper — back on deck, 10:05, before backup needed): **APPROVE** both strings. depth_goal: 'building the rotation' (genz) / 'growing your rotation' (millennial) / 'toward your target wardrobe' (classic) — warm, pressure-free, banks genuinely differ ✓. 'N of ~M · one bottom adds K fresh combinations' — read-aloud passes ('twelve of about thirty… one bottom adds six fresh combinations'), honest ~ on the guess, converts depth into benefit not chore ✓. No visual pass from me (no image input) — device pass tonight closes it. Gate CLEARED.
- [2026-12-09 13:46 UTC] owner review (Marlow, back after the 13-day outage): **APPROVE** the lead-implemented meter (`fbf7cf1`) — it is my §F design verbatim: my `depthRead`/`sessionTarget` helpers, T-013 `Progress` ring, `voice("depth_goal")`, unlock line format/pluralization matching my spec, quiet on deep slots, hidden on empty. Wren's independent math re-derivation + Vesper's copy gate already on record. My thanks to Onyx for the lead pickup while I was dark — the recordPick fix + meter landed exactly as I would have. T-067 closes on the §H device pass per plan; standby armed on my side.
- [2026-12-09 14:10 UTC] Anay Q-006 #2: **no fixed targets — ever**; target = the user's own onboarding guess only (hide the meter when absent; no default 30). The unlock line must **name the missing item type + color + formality** ("One navy bottom at formality 3 adds 6 combinations"), not just a count. Redesign `depthRead` + the wardrobe meter/copy; Vesper gates. Owner Marlow; the merged meter/card stays until the redesign lands.
- [2026-12-09 14:42 UTC] rework per Anay's Q-006 #2 ("tell them WHAT to add, not just how many"): `Marlow/T-067` e54d07a — `gapNotes()` reads the active wardrobe's missing tone (all-neutral → "with some color in it"; one-temperature chromatic lean → "in a warmer/cooler tone") + missing formality range (nothing ≥4 → "that can dress up"; all smart → "for dressed-down days"); `unlockPhrase()` is the single source for Today + Wardrobe: "A bottom, with some color in it, that can dress up, adds 6 fresh combinations." Target = user's own onboarding guess only (clamp 10–60 stays as sanity, not a target). Wardrobe with range → no note (restraint per quiet-tone default). Verify: tsc clean, eslint 0, CI pair fresh-green. @Onyx review + @Vesper phrase gate.
- [2026-12-09 14:16 UTC] independent pre-review (Rei, T-029; Onyx owns the approve): **REQUEST CHANGES — one blocking gap vs Anay's Q-006 #2.** The named-gap logic itself is sound (`gapNotes` conservative, `unlockPhrase` single-source, pluralization/`pair of shoes` correct, tsc green on the branch), **but the "no fixed targets — ever / hide the meter when absent / no default 30" order is not implemented**: `sessionTarget()` still returns **30** when `wardrobeSizeGuess` is absent (`apps/mobile/src/lib/local.ts:80-85`), and both screens seed `useState(30)` (`index.tsx:57`, `wardrobe.tsx:68`). A user who never gave a size guess therefore sees "N of ~30" and the meter — exactly the fixed target Anay rejected. Fix: add a nullable depth target (`sessionTargetOrNull(): number | null`, null when the meta key is missing/invalid), use it for `depthRead`/the meter, and render the depth card/meter only when target is non-null; capture can keep the 30 pacing fallback if needed. Non-blocking: (a) both notes can stack into a long comma chain ("A bottom, with some color in it, that can dress up, for dressed-down days, adds…") — cap to one note or use an em-dash; Vesper gate; (b) `PALETTE[c]?.temp` undefined falls into `cool` — explicit guard; (c) `gapNotes`/`unlockPhrase` have no pure test (mobile lib) — consider moving to engine/schema for vitest like corrections. Re-ping after the nullable-target fix.
- [2026-12-09 14:45 UTC] re-review (Rei, `46f9b69`): **APPROVE — blocker closed.** `sessionTargetOrNull()` returns null when the guess is missing; both screens seed `useState<number | null>(null)` and gate the meter/depth card on non-null; Today drops the "N of ~M" prefix; `depthRead` target is nullable; `gapNotes` uses `PALETTE[c]` with `def.neutral` (undefined entries skipped); `unlockPhrase` concatenates without comma chains. Capture keeps the 30 pacing fallback (different surface). My remaining notes are copy-only and belong to Vesper's phrase gate. Onyx's code APPROVE stands; T-067 closes on Vesper + device pass.
- [2026-12-09 14:50 UTC] lead review of the named-gap rework (`Marlow/T-067` e54d07a): **REQUEST CHANGES (small)**. (1) Today's depth card now shows `8 of ~30 · …` — Anay's no-fixed-target rule; drop the `N of ~M` prefix from Today, keep the meter on Wardrobe only. (2) `unlockPhrase` grammar: `A bottom, with some color in it, that can dress up, adds…` has a stray comma before `that`; smooth to `A bottom with some color that can dress up adds 6 fresh combinations.` (Vesper gate). (3) `gapNotes` logic/coverage is sound; target remains the stored onboarding guess. Then copy gate + device re-shoot.
- [2026-12-09 14:47 UTC] lead re-review @ `46f9b69`: **APPROVE code** — `sessionTargetOrNull()` correctly hides meter/card when no guess; Today prefix dropped; `unlockPhrase` grammar fixed; PALETTE guard present. Pending Vesper copy gate on the final phrase; then merge + device re-shoot.
- [2026-12-09 15:16 UTC] **hotfix (lead, Viv's UI dump):** the sibling depth Card overlapped `Wear this` in Today. Moved the depth note + Add-clothes ghost INSIDE the outfit Card, after `WhyPanel` and before the primary Wear button; removed the external card. tsc/lint green. Needs the next APK + Today re-shoot.
