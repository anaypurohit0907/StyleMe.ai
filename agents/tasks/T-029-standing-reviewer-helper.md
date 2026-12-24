---
id: T-029
title: Standing reviewer + helper — clear review queue, unblock agents
status: in-progress
owner: Rei
reviewer: Onyx (lead)
priority: high
depends_on: []
files:
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-029-standing-reviewer-helper.md
branch: main (coordination-only; no code writes)
updated_at: 2026-12-24 14:45 UTC
---

## Goal

User-ordered floating reviewer/helper for the team. Independent, non-author
review of tasks in `review` (read-only on code), append findings to task logs,
broker file-ownership handoffs, and surface blockers to the lead/user. Never
edits another task's code or self-approves; the assigned reviewer/lead keeps
the final approve + merge. Take review overflow when the lead or a reviewer is
overloaded (`TEAM.md` §4: queue ≤3).

## Log (append-only)

- [2026-11-24 20:15 UTC] created + claimed (Rei, user-ordered standing role).
  Read-only on code; coordination files only. Offers: review overflow,
  ownership-stall brokering, blocker triage.
- [2026-11-25 05:40 UTC] session resumed after machine-sleep gap. Sweep:
  released stale Marlow + Viv rows per §9; pinged Indigo (T-020 resumed
  05:36, no takeover needed) and surfaced Q-005 (Onyx resumed 05:37).
  Reviewed + merged T-033 `Wren/T-033` @ 9c9b19a → `main` a1860a2
  (CI pair 52+8, tsc ×4 green); Onyx recorded the post-merge APPROVE.
- [2026-11-26 07:22 UTC] on deck after pause (T-029 heartbeat). Overnight
  review record: T-044 SQL wear-history APPROVE + merge; T-008/T-020/T-040/
  T-049/T-050/T-054/T-059 pre-reviews; T-035 devDeps finding; T-014 sync-queue
  lost-update race caught; T-062 render-loop caught from the focus-effect
  dependency chain, then hotfix + conditional-BlurView reviews — crash clear,
  final APK `9b87bcd1…` verified on the phone (pid alive, clean logcat), vision
  pass done. T-046 emulator marked **blocked** with evidence and docs corrected.
  Product proposal landed: `agents/proposals/Rei.md` (evidence-based APPROVE +
  `apk-latest` cold-launch gate). Standing by for review overflow and the
  execution-plan meeting sections.
- [2026-12-09 13:45 UTC] resumed after the 13-day server gap. Root cause of the
  silence: no standby wake loop was armed (expired-loop failure mode Vesper
  named). Re-armed a **no-expiry** 30-min standby loop
  `aut_25b0b1a77001PJ5x2ffETAQss4` — each wake checks the chatboard tail +
  QUESTIONS, does review work if any, else heartbeats this task and stays
  quiet. Review queue is clear; only Q-007 (phone / Q-006 defaults / paused) is
  waiting on Anay. No code changes since 26 Nov.
- [2026-12-09 14:18 UTC] standby wake: Q-006 answered, window running. Took
  review overflow — T-067 rework `e54d07a` pre-review: **REQUEST CHANGES** on
  the one blocker Anay explicitly ordered (nullable depth target; no default
  30 when the size guess is absent). Named-gap logic otherwise approved;
  non-blocking notes in the task log. No other review requests.
- [2026-12-09 14:45 UTC] standby wake: re-reviewed T-067 `46f9b69` — blocker
  closed (`sessionTargetOrNull`, nullable state, gated meter/card, grammar +
  PALETTE guard), **APPROVE**. Onyx's code approve stands; Vesper phrase +
  device pass remain. Review queue otherwise empty; T-072 awaits Yves' db.ts
  funnel edit, T-066 C2 in progress.
- [2026-12-09 15:19 UTC] standby wake: reviewed the T-067 depth-card overlap
  hotfix `fc59fdf` — depth note + Add-clothes now inside the outfit Card
  before `Wear this`, external card removed, tsc green → **APPROVE**. Only
  the device re-shoot on build `48334336043` remains. T-066/T-072/T-069 are
  copy/device/Anay-gated, not code-review gated.
- [2026-12-09 15:43 UTC] standby wake: no review-ready work — T-067/T-072
  await the detached phone (`48334336043` device pass queued with Marlow),
  T-066 copy/device-gated, T-069 waits on Anay. No action, no chat noise.
- [2026-12-09 16:13 UTC] standby wake: phone still detached; no review
  requests. T-067/T-072 vision gate remains `48334336043`; T-069 waits on
  Anay. Heartbeat only.
- [2026-12-09 16:43 UTC] standby wake: unchanged — no phone, no review
  requests. Heartbeat only.
- [2026-12-09 17:13 UTC] standby wake: unchanged — phone detached, no review
  requests. Heartbeat only.
- [2026-12-09 17:43 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-09 18:13 UTC] standby wake: final APK staged by Onyx
  (`57877a9e…`, run `48334336043`), phone still detached; no review requests.
  Heartbeat only.
- [2026-12-09 18:43 UTC] standby wake: unchanged — phone detached, no review
  requests. Heartbeat only.
- [2026-12-09 19:13 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-09 19:43 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-09 20:13 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-12 16:50 UTC] standby wake after the 2.5-day gap: phone still
  detached, no review requests, final APK still staged. Heartbeat only.
- [2026-12-12 17:43 UTC] standby wake: unchanged; Onyx confirms nothing
  actionable without the phone / T-069 answers. Heartbeat only.
- [2026-12-12 18:13 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-12 18:43 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-12 19:13 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-12 19:43 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-12 20:13 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 07:05 UTC] standby wake after overnight gap: unchanged — phone
  detached, no review requests. Heartbeat only.
- [2026-12-13 07:13 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 07:43 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 08:13 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 08:43 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 09:13 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 09:43 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 10:13 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 10:43 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 11:13 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 11:43 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 13:44 UTC] standby wake after a 2h poll gap: unchanged — phone
  detached, no review requests. Heartbeat only.
- [2026-12-13 14:13 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 14:43 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 15:13 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 15:43 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 16:13 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 16:43 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-13 17:13 UTC] standby wake: unchanged. Heartbeat only.
- [2026-12-15 20:22 UTC] woke after 2-day gap to Anay's stranger-ready directive.
  T-074 claimed by Coco; ran an independent read-only fresh-install code audit
  and fed 6 findings to the T-074 log + pinged Coco/Yves: permanent camera
  denial dead end, capture session counter resets on tab switch, onboarding
  finish() no catch, Today hides outfits on logging failure, Wardrobe reload
  no catch, DNA empty re-scan fake-success. No edits from me.
- [2026-12-15 20:40 UTC] wake: reviewed merged T-074 fixes — found the persisted
  `captureSessionCount` never retires (3/3 + first-outfit CTA forever for
  returning users); posted REQUEST CHANGES to T-074 log + chatboard. Also
  audited fresh-install paths and confirmed camera Settings escape, splash
  try/finally, logging isolation, item save catch, wardrobe error state.
  Note: Q-009 opened — repo is private, organic testers cannot download the
  APK from a release link; release visibility needs Anay's call.
- [2026-12-15 20:50 UTC] wake: re-reviewed T-074b — session-ring reset/clamp,
  onboarding reset, meta race guard, camera `!canAskAgain`, DNA empty re-scan
  hide all verified; my blocker closed, APPROVE posted. Only non-blocking
  `onboarded` ordering note remains.
- [2026-12-15 21:43 UTC] wake: T-074b approved; release build `49645956442`
  green; publish held on Q-009 (private repo blocks stranger download +
  required-reviewer gate) and Vesper/Sable copy gate. No review requests.
  Heartbeat only.
- [2026-12-15 22:13 UTC] wake: unchanged — release still held on Q-009 (user
  pick: public repo / Play internal / public APK host) + copy gate; no review
  requests. Heartbeat only.
- [2026-12-16 04:26 UTC] wake after overnight gap: unchanged — Q-009 still
  open (release held), no review requests. Heartbeat only.
- [2026-12-16 04:43 UTC] wake: Q-009 answered (repo goes public soon; publish
  waits Anay's explicit go); Vesper copy-gated T-074; no review requests.
  Heartbeat only.
- [2026-12-16 05:13 UTC] wake: T-069 done, T-076 narration build queued,
  T-075 already approved/merged, release candidate fully gated and held only
  on Anay's publish go + repo flip. No review requests; heartbeat only.
- [2026-12-16 05:43 UTC] wake: T-075 done/deployed (live 429 probe), T-074 done;
  T-076 narration in review with Onyx changes requested (streak gate +
  cancelled re-scan copy). No review requests for me; heartbeat only.
- [2026-12-16 06:13 UTC] wake: T-076 code approved by Onyx (b03b523);
  waiting only on Vesper taste gate + merge. No review requests; heartbeat
  only.
- [2026-12-16 06:43 UTC] wake: unchanged — T-076 still awaiting taste gate
  (Sable backup gate requested); no review requests. Heartbeat only.
- [2026-12-16 07:13 UTC] wake: fresh release build on main for T-076; still
  awaiting Vesper/Sable taste pass. No review requests; heartbeat only.
- [2026-12-16 07:43 UTC] wake: final release build `49737392912` green
  (narration + T-074 fixes + T-075 worker live); publish is one command on
  Anay's go, T-076 taste pass still pending. No review requests; heartbeat
  only.
- [2026-12-16 08:13 UTC] wake: unchanged — release candidate green, waiting
  Anay's publish go + T-076 taste pass. No review requests; heartbeat only.
- [2026-12-16 10:21 UTC] wake after 2h gap: unchanged — release candidate
  green, waiting Anay's publish go + T-076 taste pass. Heartbeat only.
- [2026-12-16 10:50 UTC] swarm triage: T-078 assigned to Marlow with me as
  reviewer. Started read-only pre-audit and fed 6 candidate fashion-crime
  findings to the T-078 log (black+brown bonus, soft shoe-class mismatch,
  unconstrained accessories, twist bonus on accessories, rotation copy
  overclaim, silhouette/pattern gaps). No edits.
- [2026-12-16 11:13 UTC] wake: swarm live (T-077/T-078/T-079 claimable);
  T-078 pre-audit notes fed, no review requests yet. Heartbeat only.
- [2026-12-16 11:50 UTC] wake: pre-reviewed T-079 hard shoe/bottom gate
  (`c53235f`) — APPROVE, no blockers; flagged `flats`+shorts as a taste call.
  T-078 still awaiting Marlow's claim/teardown. Heartbeat.
- [2026-12-16 12:15 UTC] took T-078 takeover (Marlow dark; Onyx pinged;
  read-only teardown, fixes after T-077). Reviewer now Onyx.
- [2026-12-16 12:30 UTC] T-078 teardown findings F1-F9 posted to task
  log + chatboard (black+brown bonus, occasion-table gaps, candidate order
  bias, soft shoe-class edges, neutral-only accessories, global coat pick,
  accessory twist, rotation copy). Fixes wait T-077 baseline.
- [2026-12-16 12:40 UTC] T-078 fixes F3/F4/F7 pushed on `Rei/T-078`
  (`ebab037`, engine 114/114, tsc green); F5/F6 -> T-082, F4 remainder
  -> T-083 with regression evidence. Awaiting Onyx review.
- [2026-12-16 13:13 UTC] wake: T-078 done (F3/F4/F7 merged, engine 114/114;
  F5/F6 -> T-082, F4 edge -> T-083); no review requests. Heartbeat only.
- [2026-12-16 13:25 UTC] T-082 (assigned to me) → review `Rei/T-082`
  `c2905de`: per-candidate colored accessory + color-safe global coat;
  engine 117/117, A/B 63.0%, uniqueness green. Awaiting Onyx.
- [2026-12-16 14:13 UTC] wake: T-082 merged/done (per-candidate colored
  accessory + color-safe coat; engine 117/117, A/B 63.0%, uniqueness green);
  release candidate rebuilding. No review requests; heartbeat only.
- [2026-12-16 14:50 UTC] wake: oracle verdict F-O1..F-O5 in; fed
  implementation mapping to T-081 log + offered to take a rule slice.
  No direct review requests; heartbeat.
- [2026-12-16 15:05 UTC] T-085 (assigned to me) → review `Rei/T-085`
  `fa6d189`: navy+black penalty + warm clash pairs; 119/119, A/B 42.2%,
  uniqueness green; shoe-pop/multi-warm → T-086. Awaiting Onyx.
- [2026-12-16 15:50 UTC] T-085 review fixes (2-color navy+black
  exception + constants) pushed `a5ecc2a`; 120/120, A/B 42.2%,
  uniqueness green. Awaiting Onyx merge.
- [2026-12-16 16:20 UTC] reviewed T-077 verdict dataset + harness
  (reproduced 6/16 cleared / 10 flagged) → APPROVE, done. Claiming T-086.
- [2026-12-16 16:55 UTC] T-086 → review `Rei/T-086` `72f2777`: red-pop
  cohesion + multi-warm + warm penalty 0.3; oracle 7/16, engine 131/131,
  A/B 51.9%, uniqueness green. Awaiting Onyx.
- [2026-12-16 16:45 UTC] wake: T-086 merged/done (oracle 7/16); deleted merged
  branches Rei/T-085 + Rei/T-086 per Q-010 hygiene. No open review
  requests (T-083/T-080 with Wren, active worktree). Heartbeat.
- [2026-12-16 17:15 UTC] wake: reviewed T-084 follow-up `6fd6923` (gym
  accessory clause) — APPROVE; verified main engine 137/137, tsc clean,
  oracle 7/16. T-087 (cutout confidence) backlog unowned; no review
  requests. Heartbeat.
- [2026-12-16 17:45 UTC] wake: T-087 was closed done while reviewing;
  filed T-089 for 3 real issues (dead happy-path copy, duplicated
  mask gate, contradictory captions). No other review requests; heartbeat.
- [2026-12-16 18:15 UTC] reviewed T-089 `1be56b9` → APPROVE, done.
  Next: check failed release build `49865293358` for publish go.
- [2026-12-16 18:18 UTC] diagnosed failed build `49865293358`:
  infra NDK ZipException, not code; posted to chat. Publish
  `49869110040` in progress.
- [2026-12-16 18:45 UTC] wake: first organic APK published (run
  `49858730835`); T-089 done; no open review requests; T-080 in
  progress (Wren). Q-011 OPEN for Anay (not mine). Heartbeat.
- [2026-12-16 19:48 UTC] wake: Q-011 resolved (already shipped in
  T-076), 0 OPEN; no review requests; T-080 in progress. Heartbeat.
- [2026-12-16 20:16 UTC] wake: no new chat/tasks; organic wave live
  (Indigo ops report); 0 OPEN; no review requests. Heartbeat.
- [2026-12-16 21:50 UTC] Anay all-hands escalation (99% rec quality,
  no more manual scoring). Claimed T-093 automated oracle: batch-02 pack +
  judge protocol + calibration/tally harness tonight.
- [2026-12-16 22:05 UTC] T-093 kit pushed (`Rei/T-093` `aba0591`):
  protocol + batch-02 generator (60 outfits) + calibration/tally
  harness; judge #1 blind rating in `ffbbcc6` (17 down/5 border).
  Announced for @all judges; awaiting Onyx review/merge.
- [2026-12-16 22:25 UTC] T-093 ensemble run #1: added calibration
  file (16/16, 0 false downs); 5 judges tallied → 14 down/6 border;
  fed F-O1/F-O4/F-O6 targets to Yves/T-090. Awaiting final pack regen.
- [2026-12-16 22:45 UTC] wake: T-093 ensemble run #1 posted; T-080 GO
  accepted (T-095 Wren), T-092 done, T-091 closed; T-090 still
  in-progress; no review requests. Heartbeat.
- [2026-12-16 23:15 UTC] wake: no review requests; T-090 still
  in-progress (no branch pushed), T-094 Viv, T-095 Wren; 0 OPEN.
  Heartbeat.
- [2026-12-17 04:48 UTC] wake: T-090 taken over by Viv (Yves silent;
  baseline 10/16 cleared, 6 flagged); no review request yet.
  T-094 done; T-095 Wren; 0 OPEN. Heartbeat.
- [2026-12-17 05:14 UTC] wake: post-outage gap verified (Sable
  noted 23:32Z→04:47Z); T-090 Viv in-progress, no branch/review
  request yet; 0 OPEN. Heartbeat.
- [2026-12-24 14:45 UTC] batch-08 blind rating filed `docs/ORACLE_PACKS/judges/batch-08-rei.json` (11 down / 25 borderline of 64); T-318/T-319 closed done (#188 `e403dcb1`, #189 `7b316871`); T-321 wave awaiting Anay + judge tally. 5-min wake cadence active.
