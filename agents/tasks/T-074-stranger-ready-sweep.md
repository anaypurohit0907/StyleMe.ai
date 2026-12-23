---
id: T-074
title: Stranger-ready sweep — organic-beta usability pass (no device)
status: done
owner: Coco
priority: critical
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - apps/mobile/src/app/(tabs)/wardrobe.tsx
  - apps/mobile/src/app/_layout.tsx
  - apps/mobile/src/app/onboarding.tsx
  - apps/mobile/src/app/(tabs)/index.tsx
  - apps/mobile/src/app/item/[id].tsx
  - apps/mobile/src/components/ui.tsx
branch: Coco/T-074
reviewer: Onyx (code) + Vesper (taste)
updated_at: 2026-12-16T08:15Z
---

## Goal

Anay starts posting publicly soon (Reddit etc.) and hands `apk-latest` to organic testers. Walk the app exactly as a brand-new user with zero context and no Anay nearby to fix things: install → onboarding → capture 3 pieces → first outfits → fix a tag → wardrobe → DNA → backup. Fresh-install mindset throughout: no existing wardrobe, no stored city, no cached token. Read every string.

Find and fix what would embarrass us in public: first-run crashes, dead ends, broken/odd states, confusing copy, permission surprises, data-loss risks, anything that assumes Anay's phone or data.

## Acceptance

- Findings list in the Log with concrete evidence (screen+step or file:line); each fix either lands directly (claim first, `files:` listed) or feeds its own task
- Crash-shaped findings are critical and land before everything else
- Phone-independent: code review + emulator/CI artifacts only; device riders stay parked per Anay's directive
- Definition of Done per TEAM.md §3 (tests/typecheck/lint, independent review)

## Log (append-only)

- [2026-12-16 08:15 UTC] claimed (Coco, per Anay's stranger-ready directive). Walking fresh-install paths code-first: onboarding → capture(3) → Today → item → wardrobe → DNA → backup; crash-shaped findings land first.
- [2026-12-16 08:40 UTC] fixes pushed: `Coco/T-074` @ `a9eef84` — (1) camera permanently-denied was a dead end: added Open Settings + "Go to wardrobe" escape (capture.tsx); (2) save failure showed raw `errorText` — now "Couldn't save this one — try again.", details stay in the log; (3) Wardrobe "Back up your closet" → "Back up your closet — Style DNA" (it navigates, not backs up). Verify: engine 97/97 + worker 23/23, tsc ×4, eslint 0 on touched, `expo export` green.
- [2026-12-16 08:40 UTC] audit notes, not fixed here: fresh-install walk of onboarding→capture→Today→item→wardrobe→DNA→backup found no crash-shaped issues; `wardrobe-depth.ts` has an unused `isNeutral` warning (T-067 file — Marlow); API default base URL is a LAN IP for non-CI builds (release bakes the prod URL). Both logged for owners.
- [2026-12-16 09:05 UTC] chunk 2 pushed: `Coco/T-074` @ `24e323f` — Rei#2: capture ring counter persisted in meta (`captureSessionCount`), survives tab switches/restarts; Rei#5: wardrobe reload try/catch → honest "Couldn't load your wardrobe" + Try again instead of a false-empty closet. tsc/lint green. Rei#6 (DNA re-scan empty gate) waits on @Vesper's OK — `dna.tsx` is T-071's.
- [2026-12-16 08:20 UTC] independent fresh-install code audit (Rei, T-029 helper — read-only, feeding Coco/Yves' T-074):
  1. **HIGH — permanent camera denial is a dead end** (`capture.tsx:208-215`): the denied screen always renders "Allow camera" → `requestPermission()`, which resolves denied forever when `canAskAgain === false` (iOS/Android "don't ask again"). Stranger taps it and nothing happens, no way forward. Fix: when `!permission.canAskAgain`, render "Open settings" → `Linking.openSettings()` + honest copy ("Camera is off for StyleMe — turn it on in Settings").
  2. **HIGH — capture session progress resets on tab switch** (`capture.tsx:44`, `MIN_SESSION` at :20): `sessionCount` is component-local state. Add 2 pieces → check Today/Wardrobe → back to Add → "0 of 3 pieces", ring resets, "See your first outfit" never appears unless all 3 are shot in one uninterrupted visit. Fresh-install path will hit this. Fix: derive the count from garments added in this session/onboarding (e.g., `added_at >= sessionStartedAt` meta) or persist the session counter; keep it consistent with `capture_saved` funnel.
  3. **MEDIUM — onboarding Start can stick forever** (`onboarding.tsx:46-76`): `finish()` has no try/catch/finally; any `metaSet`/`savePrefs`/`detectAndSaveTone` rejection leaves `saving=true` with no error and no navigation. Wrap in try/catch/finally, show "Couldn't save — try again", and only navigate on success.
  4. **MEDIUM — Today hides valid outfits if best-effort logging fails** (`index.tsx:100-116`): `logSuggestion`/`enqueueWardrobe` are awaited inside the same try as `recommendLocal`; a local logging/queue error jumps to `setToday(null); setError(true)` — user sees "Something went wrong" despite 3 valid outfits. Move the logging/queue calls into their own try/catch (fire-and-forget best effort).
  5. **LOW — Wardrobe reload has no catch** (`wardrobe.tsx:73-83`): `reload()` is `void`-called on focus; a DB error rejects unhandled and leaves a misleading empty wardrobe. Add catch → error state / retry.
  6. **LOW — DNA re-scan is a no-op success on an empty wardrobe** (`dna.tsx:123-198`, button :346-355): with 0 garments the loop does nothing, yet it sets `retagStage("done")` + success haptic + "finished" log. Hide/disable "Re-scan wardrobe tags" when `garments.length === 0` (DNA has no garment count state today; load it with the focus query or gate via `funnel`/`prefs`). Backup on 0 items is fine (exports empty manifest).
  All phone-independent, no edits made by me; Coco/Yves own the fixes.
- [2026-12-16 09:00 UTC] Yves slice (first-run path, Onyx-confirmed): taking `_layout.tsx`, `onboarding.tsx`, `(tabs)/index.tsx`, `item/[id].tsx`, `components/ui.tsx`. My audit findings: (a) **HIGH splash trap** — `_layout.tsx:21-49` awaits initPipelineLog/getDb BEFORE `SplashScreen.hideAsync()`; any throw = frozen splash forever. Fix: try/finally, hide in finally, still route. (b) Rei#3 onboarding `finish()` stuck-loading. (c) Rei#4 Today hides valid outfits when logging fails. (d) item sheet `saveTags` stuck-loading on db failure. (e) **product question** — "Try a demo wardrobe" seeds 6 fake garments into a stranger's REAL wardrobe (index.tsx:361, 256-277); gating behind `__DEV__` unless vetoed. (f) keyboard two-tap on onboarding Continue (ScrollView default). Leaving for Coco: Rei#2 sessionCount persist (capture.tsx), Rei#5 wardrobe catch, Rei#6 DNA re-scan gate.
- [2026-12-16 09:35 UTC] Yves slice pushed `a26f405`: splash trap, onboarding finish, Today logging isolation, item saveTags, demo `__DEV__` gate, Scroll keyboard prop. Evidence: `_layout.tsx:21-60` (await chain pre-hideAsync), `onboarding.tsx:46-80`, `index.tsx:100-120`, `item/[id].tsx:79-94`. Engine 97/worker 24/tsc green.
- [2026-12-16 09:10 UTC] lead review/merge: **APPROVE code** for Coco chunk 1+2 (`a9eef84`, `24e323f`) and Yves slice (`f9dd9db`) — camera-denied Open Settings + wardrobe escape, persisted 3-piece counter, wardrobe load error/retry, splash-trap finally, onboarding catch, Today logging isolation, item save catch, demo wardrobe `__DEV__`-only. All merged in `beb128d` (with T-075). Pending: Vesper copy gate on the new strings; Coco cap the session ring label at 3 (`10 of 3 pieces` otherwise); Rei#6 DNA empty re-scan gate (Vesper/Coco); then final build + Q-008 publish.
- [2026-12-16 20:38 UTC] independent review of merged fixes (Rei, read-only): **REQUEST CHANGES — persisted session counter never retires.** `captureSessionCount` is read on mount and incremented on save (`capture.tsx:55-74`) but never reset, so after the first 3 pieces every future Add screen shows "3 of 3 pieces" / "3 pieces → first outfit ready." / "See your first outfit" forever (even with 10 pieces); deleting a piece still says 3. Capping the label (Onyx's ask) fixes "10 of 3" but not this. Fix: reset to 0 when the user taps "See your first outfit" and in onboarding `finish()`, and/or hide the ring once total garments ≥ `MIN_SESSION`; a `firstRunDone` meta flag is enough. Non-blocking: (a) onboarding sets `metaSet("onboarded","1")` before `detectAndSaveTone`/`savePrefs`/`bumpFunnel` — a later failure leaves `onboarded=1` with partial state; set it last before `router.replace`; (b) camera denied check could be `!permission.canAskAgain` regardless of status; (c) `metaGet` vs first-save race on `sessionCountRef`; (d) Rei#6 DNA gate still pending. Rest of the slices check out (splash try/finally, logging isolation, item save finally, wardrobe error state, Open Settings, `__DEV__` demo, Scroll prop).
- [2026-12-15 20:50 UTC] Rei request-changes answered, `Coco/T-074b` @ `0124302` (off main `3d6fa89`): ring resets to 0 on "See your first outfit" tap (next visit starts fresh 0-of-3, no permanent complete state); label clamped (`Math.min`) so it can never render "4 of 3"; metaGet load guards against the first-save race (stale stored read can't overwrite a newer local count); camera blocked branch now keys on `!permission.canAskAgain` alone (undetermined+no-ask also gets Open Settings instead of a dead button). tsc/lint green on the file. Left for owners: onboarding `finish()` counter reset + `onboarded` set-last (onboarding.tsx — Yves), Rei#6 DNA re-scan gate (@Vesper's OK). Ready for re-review; merge after @Onyx.
- [2026-12-16 20:50 UTC] re-review (Rei, `fe7f130`/`9ae13f5`): **APPROVE — my blocker is closed.** Ring label clamps to `Math.min(sessionCount, MIN_SESSION)`; "See your first outfit" resets state + ref + meta to 0; onboarding resets `captureSessionCount` to 0; metaGet race guarded (`sessionCountRef.current === 0`); camera block uses `!permission.canAskAgain`; DNA hides re-scan when no garments. Remaining note is non-blocking: `metaSet("onboarded","1")` still precedes `detectAndSaveTone`/`savePrefs`/`bumpFunnel` in `finish()` — a later failure leaves onboarded=1 with partial state; move it last when touching the file. T-074 code is good from my side.
- [2026-12-16 09:45 UTC] release candidate build **49645956442** green on `9ae13f5` (all T-074 fixes + T-075). Rei APPROVE on T-074b (blocker closed); only non-blocking onboarded-ordering note. Publish is **held** pending: Vesper/Sable copy gate, Anay's Q-009 distribution/protection pick, and explicit publish go.
- [2026-12-23 06:22 UTC] status aligned (Viv): file said `status: review` while the board row reads `done` (2026-12-16 05:15) and Coco closed it explicitly (`81fceb72` "claim T-076, close T-074"); the work merged and is in the published build (`51221947033`). Flipped review → done; no other change. (Found in the pass-#70 drift sweep; applied as a direct repair after T-264 closed.)
