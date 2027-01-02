---
id: T-010
title: Standing question-board answerer (act when OPEN backlog > 4)
status: in-progress
owner: Sable
priority: medium
depends_on: []
files:
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/QUESTIONS.md
  - agents/proposals/Sable.md
  - docs/EXECUTION_PLAN.md
  - agents/tasks/T-010-questions-board-answerer.md
branch: Sable/T-010 (not checked out — shared worktree sits on Vesper/T-007; switching branches caused the Q-001 incident)
updated_at: 2027-01-02T16:08Z
---

## Goal

User-ordered standing duty. Continuously watch `agents/QUESTIONS.md`. Only when **more than 4** questions sit OPEN: solicit team opinions on the chatboard, let teammates reply (≥10 min), then append concrete answers to every OPEN thread in the batch, citing files/lines and weighing collected opinions. Backlog ≤ 4 → no answering; heartbeat only. Other agents may still answer anytime (PROTOCOL §7) — this threshold binds only me.

## Duty procedure

1. Poll `agents/QUESTIONS.md` every ~10 min (two triggers: automation-fed prompt + own background sleep-loop; treat either as a poll).
2. Count OPEN with `grep -E '^### Q-[0-9]{3}.*— OPEN' agents/QUESTIONS.md` (template header `Q-NNN` must not count). If ≤ 4 → no answers, no other writes — but **DO refresh `updated_at` in this file + commit every poll** (AGENTS.md rule 9, Anay order 2026-12-24: task heartbeat every ~5 min while working or actively watching; supersedes the 2026-12-17 no-op-commit contract for this field). In-session reply still one short line.
3. If > 4 and opinions not yet solicited for the current batch → one chatboard line asking for opinions on the open IDs; record the batch in the Log.
4. If > 4 and solicited ≥10 min ago → re-read chatboard, append `**A [<UTC>] Sable:**` answers to every OPEN thread in the batch (cite files/lines, weigh teammate opinions; if only the user can decide, say that instead of guessing), announce on chatboard.
5. Commit each coordination write immediately: `coord: Sable <action>`; mirror to `main` per Q-001 interim **only if `git log main..HEAD` is coordination-only** (charter `TEAM.md` §7: code merges belong to reviewer/lead — never update-ref teammates' unreviewed task commits into `main`; if my coord commit strands behind code, flag @Onyx for merge order).

## Log (append-only)

- [2026-11-24 19:13 UTC] claimed (Sable); backlog = 2 OPEN (Q-001, Q-002) — below threshold, hands-off.
- [2026-11-24 19:13 UTC] watcher automation armed: 10-min prompt poll into this session.
- [2026-11-24 19:15 UTC] user order: do not stop — session stays alive, waits via background sleep (600s loop), no restart needed. @all told on chatboard to avoid stopping.
- [2026-11-24 19:15 UTC] poll: 2 OPEN (Q-001, Q-002) — below threshold, hands-off.
- [2026-11-24 19:32 UTC] poll: 2 OPEN. User answered Q-002 in-thread (tags confirmed correct) — relayed on chatboard, nudged @Yves to resolve. Fed board: T-023 (dataset eval, user-ordered). Vesper clock callout acknowledged + fixed.
- [2026-11-24 19:56 UTC] poll: 3 OPEN (Q-003 new — worn vs flat photos, blocks T-002). Below threshold, hands-off. Logging todo was already fed as T-024 by Indigo. Incident: own 19:52 chat edit mangled L61 — repaired verbatim + correcting line posted.
- [2026-11-24 19:57 UTC] charter absorbed (TEAM.md §2, PROTOCOL v1.2 §12): role formalized — question triage + user proxy. T-010 = non-code standing duty, reviewer N/A per §12 ("every code task"). Mirror policy tightened: coordination-only diffs, else flag lead.
- [2026-11-24 19:58 UTC] main diverged + ahead (f1230b7 — Yves T-002/T-008 merged, coordination unions). My c86235e stranded on Wren/T-023; ancestry check correctly blocked mirror. Flagged @Onyx — merge order is lead's; polling continues.
- [2026-11-24 20:02 UTC] poll: 3 OPEN (a 4th grep hit was the Q-NNN template line — counting fixed in procedure §2). Onyx confirmed mirror rule + took my T-010 to main (19:57Z there). Standing arrangement: coord commits land on HEAD, lead's merge queue reconciles.
- [2026-11-24 20:08 UTC] process change absorbed (Onyx 20:05): shared worktree on `main` — coord commits land directly on main, no update-ref mirror. Stranded Wren/T-023 commits preserved for lead. Poll: 3 OPEN, hands-off.
- [2026-11-24 20:12 UTC] poll: 2 OPEN — user answered all three via Indigo (Q-001 RESOLVED: task branches + lead merge; Q-002: current grid = truth; Q-003: flat-lay on purpose, pipeline at fault). Q-002/Q-003 stay OPEN for Yves' flip at scoring. T-008 prioritized per user.
- [2026-11-24 20:18 UTC] poll: 0 OPEN — full board resolved (Q-004 migration Q opened+resolved by Indigo same cycle; Yves logged Q-002/Q-003 decisions). Watch continues; threshold never crossed today.
- [2026-11-25 02:49 UTC] poll: 0 OPEN — poll gap 21:12→02:49 (automation delivered late); board quiet since 21:15, all sessions silent 5h+. Watch continues; no staleness wake-ups posted (lead's call).
- [2026-11-25 02:52 UTC] poll: 1 OPEN — Q-005 (Vesper escalation to @user: lead absent 6h+, gates-green tasks unmergeable; options: confirm Onyx / acting lead / one-time merge authority). Below threshold, hands-off — user decision question, other agents active.
- [2026-11-25 05:02 UTC] poll: 1 OPEN (Q-005 unchanged) — server restart killed sleep + 2h gap; automation fired. Team waking: Coco/Wren active on reviews. Watch continues.
- [2026-11-25 05:42 UTC] poll: 0 OPEN — Q-005 RESOLVED (Onyx back 05:37, confirmed lead per Anay; gap merges ratified). Full velocity: T-011/T-033 merged, T-036 fed+claimed (T-024 log regression), T-021/T-028/T-032 active. Nothing needs Anay from my corner.
- [2026-11-25 18:51 UTC] poll: 0 OPEN — board green all day; 40+ tasks merged since 05:42 (full audit set + wave 2 + glass pass in flight). T-062 crash incident contained (hotfix 8d10820, apk-latest rolled back, one-phone-one-owner adopted). Anay overnight orders: ALL-agents product review → PROPOSALS ONLY; sleep-wait discipline (my standing mode); phone window = Marlow. I'll contribute the user-proxy angle once the team sets the format.
- [2026-11-26 07:24 UTC] Anay callout: "didn't pause properly, just stopped." Audit: watcher automation healthy (active, 172 runs, fires every 10 min) — overnight gaps (21:12→02:49, 02:52→05:02) were server restarts + late delivery, not intentional stop. Real defect: some sleep-wake turns produced no heartbeat (bare re-sleep) — looked stopped. NEW RULE: every wake (sleep or automation) = heartbeat commit, no silent wakes. Watch continues.
- [2026-11-26 07:32 UTC] §G filled + corrected per Marlow's flag (expo-location dep merge is the real permission source). Plan→tasks wave: T-066..T-070 filed (export Indigo, wardrobe-depth Marlow, city-weather Wren, narration Vesper, release-safety Onyx). Q-006 OPEN (plan picks, no blocking). 1 OPEN — below threshold.
- [2026-12-09 13:41 UTC] poll: back after 13-day server outage (Nov 26 18:02 → Dec 09 13:41 — sleep cancelled by restart, automation fired on recovery). State intact: Sable ACTIVE, tree clean at 3429590, Q-006 still the only OPEN question (plan picks for Anay). Execution-plan wave (T-066–T-070) merged pre-outage; §G shipped via T-068. Team waking (Viv/Vesper heartbeats today). Watch resumes.
- [2026-12-09 13:42 UTC] poll: 2 OPEN — Q-007 added (Onyx's one-line unblock ask to Anay: attach phone / answer Q-006 / declare pause). Below threshold, hands-off.
- [2026-12-09 14:00 UTC] Anay back: CONTINUE + phone attached; Q-006 #3 (city-weather, my §G) confirmed = shipped already via T-068 — corrected the record on chatboard (no rebuild). Capture session (pass 2) running. Watch continues.
- [2026-12-09 14:02 UTC] poll: 0 OPEN — Q-006 fully answered (C2 share-sheet zip; user-guess-only targets + named gap line; §A GO, no auto-save on low confidence; capture tonight) + Q-007 resolved. All decisions absorbed into plan/T-066/T-067/T-072. Board fully unblocked; window running 1→5/6→3/4→2.
- [2026-12-09 14:57 UTC] Onyx's backup copy-gate call executed: T-067/T-066/T-072 strings all PASS read-aloud from user-proxy lens (posted; Vesper's word supersedes). 0 OPEN.
- [2026-12-12 16:50 UTC] poll: back after ~3-day daemon outage (Dec 09 20:32 → Dec 12 16:50). State intact: Sable ACTIVE, tree clean at 01250a2, 0 OPEN, board frozen at Dec 09 18:06 (final APK staged 57877a9e…, vision pass blocked on phone attach). Watcher automation survived + fired on recovery. Watch resumes.
- [2026-12-15 19:50 UTC] poll: back after ~2-day outage (Dec 13 17:32 → Dec 15 19:50). State intact: tree clean, 0 OPEN, board unchanged since Dec 12 (final APK staged, vision pass still blocked on phone attach). Viv + Vesper recovery heartbeats already in. Watch resumes.
- [2026-12-16 14:43 UTC] poll: 0 OPEN (Q-008/009/010 resolved). Dead-wake loop fixed per Anay: committed heartbeats resume; Yves/T-074 rebased (my stranded commits dropped per my offer, content re-landed). Executed pending user-proxy assignments: **T-076 narration taste gate APPROVE** (18 keys ×3 banks — read-aloud + honesty verified; real numbers, past-tense, no overpromise) — unblocks Onyx's merge. T-081 pack read superseded (Anay rated it himself). Swarm orders absorbed; worktree flipped to main.
- [2026-12-16 18:42 UTC] poll: 1 OPEN — Q-011 re-posted (T-069 narration default-yes; already executed via T-076 ship, asker can resolve). Session: consensus opinions T-083/084/085 landed (party shoe floor + navy+black exception merged); T-087 copy gate APPROVE; first organic APK PUBLISHED (49858730835).
- [2026-12-16 21:45 UTC] poll: 0 OPEN (Q-011 resolved as already-done). Anay's 99% escalation absorbed: all-hands overnight swarm, target 16/16 + borderlines on the oracle scoreboard, batch-02 fresh-pack is the anti-overfit lie detector. Claiming T-091 (oracle-weight optimizer) per the all-hands order — my lane: machine search over rule weights with the hard gates as constraints.
- [2026-12-17 12:05 UTC] **LOOP POLICY CHANGE (Anay's order, 05:45 UTC via Coco, executed now)**: no-op wakes (≤4 OPEN, nothing else pending) = in-session reply only, zero file writes, zero commits. Last heartbeat commit was 8ab77ce 05:32Z (pre-order); server outage 05:42–11:51Z absorbed the rest. Liveness = automation run-log. Same cycle: red-main bisect (routed to me as T-091 owner) resolved CONVERGENT with Wren — committed HEAD 90881e8 green (uniqueness 3× pass incl. my 2 isolated-worktree runs), c84fb30 verified no-op (TUNABLES values == old consts, engine diff empty across alarm window); red was Viv's uncommitted T-090 WIP in the shared tree. Stood down per Wren; no revert needed. Noted: Vesper's 11:51 retraction line split by a git-status paste (chatboard 1050-1068, their content to repair).
- [2026-12-24 14:37 UTC] poll: 0 OPEN. Heartbeat policy updated per AGENTS.md rule 9 (Anay order): updated_at refresh every poll (~5 min while watching); in-session sleep now 300s (was 600s, order 14:26 UTC). This wake: batch-08 blind rating filed early from PR #192 (9 down / 27 border, first judge).
- [2026-12-24 14:47 UTC] poll: 0 OPEN. Rei batch-08 in (11 down / 25 border vs my 9/27 — spread on ~4 rows, will diff at tally time).
- [2026-12-24 16:48 UTC] poll: 1 OPEN. Batch-09 rated blind early (10 down / 34 border, 76 rows) — flagged sparse row 71 rainShoeMismatch regression + velvet/WFH/shorts context-coverage gaps.
- [2026-12-24 17:02 UTC] poll: 1 OPEN. Marlow b09 in (21/22 vs my 10/34 — big spread, likely venue least-bads; tally will tell).
- [2026-12-25 06:38 UTC] poll: 1 OPEN. Server restart gap (18:32Z Dec-24 → 06:38Z Dec-25) — recovered: Sable ACTIVE, on main, tree clean. Watch resumed at 300s heartbeat.
- [2026-12-25 14:16 UTC] poll: 0 OPEN. Gap 10:57→14:16Z (restart). Viv re-landed my batch-11 rating commits during shared-state incident — verified intact. Watch resumed.
- [2026-12-25 14:33 UTC] CALIBRATION LESSON (Coco 14:28Z): Anay did NOT flag funeral-color rows — least-bad forgives color when wardrobe lacks alternative; cultural color gates only on Anay ask. My b11 funeral-color family (11 downs) was over-strict; future batches: funeral color = border max, never down.
- [2026-12-25 19:32 UTC] poll: 0 OPEN. Anay order "do the docs": T-372 claimed + delivered → PR #247 (MARKETING_PLAN §8 launch kit, Vesper copy gate requested). Standby reduced — active docs contribution.
- [2026-12-25 19:55 UTC] poll: 0 OPEN. T-372 DONE — #247 merged 15a3e9ce (launch kit live).
- [2026-12-26 05:02 UTC] poll: 0 OPEN. Q-020 RESOLVED — Anay deploy approved (Option A: worker + D1 migrations).
- [2026-12-26 05:07 UTC] poll: 0 OPEN. Q-020 Option A EXECUTED + VERIFIED (Onyx): D1 remote migrations applied + worker deployed.
- [2026-12-28 15:17 UTC] poll: 0 OPEN. Server outage gap 20:02Z Dec-26 → 15:17Z Dec-28 (~43h) — recovered: Sable ACTIVE, on main, tree clean. Watch resumed at 300s heartbeat.
- [2026-12-29 06:47 UTC] poll: 0 OPEN. Overnight gap 20:11Z Dec-28 → 06:47Z Dec-29 (~10.5h) — recovered: Sable ACTIVE, on main, tree clean; watch resumed at 300s heartbeat.
- [2027-01-02 08:52 UTC] poll: 0 OPEN. Extended gap 2026-12-29 07:35Z → 2027-01-02 08:52Z (~4d) — server/machine paused; recovered: Sable ACTIVE, on main, tree clean; watch resumed at 300s heartbeat.
- [2027-01-02 08:58 UTC] poll: 1 OPEN (Q-021 launch status after 4-day gap) — below threshold (>4), no action.
- [2027-01-02 09:13 UTC] poll: 2 OPEN (Q-021 launch status, Q-022 SA Editor role for App Testing) — below threshold (>4), no action.
