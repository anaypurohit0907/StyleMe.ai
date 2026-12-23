---
id: T-272
title: Settings/edge-case fuzz findings (T-271 lead lane) — restore vs retag/reset/backup race, poll double-tap, cancel-city race, retry-tagger double-tap
status: done
owner:
reviewer:
priority: medium
depends_on: [T-270]
files:
  - apps/mobile/src/app/(tabs)/dna.tsx
  - agents/tasks/T-272-settings-restore-race-guards.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/mobile-ux.md
updated_at: 2026-12-23T08:55Z
---

## Findings (Onyx T-271 Settings + edge cases code-first fuzz)

1. **Restore races (medium):** while `restoring` is true, Reset/Save backup/Re-scan/Crash+Confidence toggles/city editor stay enabled; `retagAll` loops over pre-restore garments and writes attrs while `restoreBackup` replaces the DB + photos; `saveBackup` during restore reads half-replaced state; Reset during restore clears prefs mid-replace. Guard: disable those controls while `restoring`; block `retagAll`/`reset`/`saveBackup`/`pickRestore` when `restoring`; block `doRestore` while `retagging`/`backupBusy`.
2. **Restore picker double-tap (low):** `pickRestore()` has no in-flight guard; Restore Btn is only `loading={restoring}` (not while SAF picker is open) → rapid taps can launch two SAF intents / overwrite candidate. Add `pickingRestore` state + loading/disabled.
3. **Poll answer double-tap (low):** `answer(poll)` has no busy guard; two rapid taps on poll options run two `answerPoll` read-modify-writes (lost update/double bump) + double `poll_answered` funnel. Guard with `pollBusy` / disable option buttons while answering.
4. **Cancel during saveCity (low):** Cancel button in city editor is enabled while `cityBusy`; tapping Cancel sets `cityBusy=false` + clears draft, then the in-flight `resolveCityWeather` resolves and still calls `metaSet("city", …)`/`setCity`/`closeCityEditor` — cancel doesn't cancel. Track a save token/ref (or disable Cancel while busy).
5. **Retry model load double-tap (low):** `retryTagger()` has no in-flight guard; rapid taps create multiple `OnnxTagger` instances + concurrent `checkHealth`. Add a ref guard.
6. **Crash/Tag-confidence rapid toggle closure (low):** both handlers read the state closure (`!crashOn`) — two taps within one frame compute the same next value instead of toggling back; minor, functional-updater or ref if touched.

## Notes

- `resolveCityWeather` already catches network errors/timeout (3s) and returns null — good.
- Backup whitelist intentionally excludes device prefs (theme/crash/confidence) — fine, not a bug.
- **dna.tsx is touched by active T-270 (Rei, PR #141) — coordinate merge order before editing.**
7. **Restore photo writes precede the DB transaction (low, backup.ts):** `restoreBackup` writes archive photos into `garments/` (same basenames as existing rows) BEFORE `withExclusiveTransactionAsync`; if the DB transaction fails/rolls back, the old wardrobe's photo files have already been overwritten by the backup's (or orphaned), contradicting the T-124 "mid-restore failure rolls back to the prior wardrobe" promise. Fix idea: stage photos under temp names / write after commit (or backup old files first) when touched.
- [2026-12-23 09:35 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #150 merged (Rei independent LGTM; typecheck+tests + notebooks + arm64 12m53s PASS; branch cleaned): restore/retag/backup/reset/pickRestore mutual exclusion + disabled controls, pickingRestore loading, pollBusy guard, city save cancel token, retryTagger ref guard, crash/confidence refs, backup.ts photo staging + swap after DB commit. **done.**
