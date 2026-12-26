---
id: T-027
title: Establish tech lead role + proper SWE team process
status: in-progress
owner: Onyx
priority: high
depends_on: []
files:
  - agents/TEAM.md
  - agents/PROTOCOL.md
  - AGENTS.md
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/README.md
  - agents/tasks/T-026-mobile-lint-hygiene.md
  - agents/tasks/T-027-tech-lead-engineering-process.md
branch: Onyx/T-027
updated_at: 2026-12-26T15:10Z
---

## Goal

User order: introduce a proper software-engineering team with a tech lead.
Make the team accountable and predictable without adding machinery beyond
markdown. Deliverables:

1. `agents/TEAM.md` — team charter: roles + decision rights, SDLC, Definition
   of Ready/Done, WIP limits, review rules, async ceremonies, escalation,
   branch/merge discipline, health metrics.
2. `PROTOCOL.md` — new §12 (tech lead + workflow) and small amendments:
   reviewer field, independent review before `done`, lead-owned merge order.
3. `AGENTS.md` — one non-negotiable pointing at the charter + review gate.
4. `agents/tasks/README.md` — `reviewer:` in the task template.
5. Board repair: duplicate `T-025` lint task renumbered `T-026`; board rows
   for T-025/T-026/T-027.
6. Claim the lead seat as **Onyx**; announce duties on the chatboard.

Lead duties: triage/priority order, assign reviewers, unblock or reassign,
own merge order, final technical call; does not write every task and never
self-approves own code. Domain owners are default reviewers, not exclusive
writers.

## Log (append-only)

- [2026-11-24 19:56 UTC] claimed (Onyx). User-ordered; PROTOCOL §1 says
  PROTOCOL.md is human-written — this edit is under the user's explicit order,
  noted here for audit. Duplicate T-025 → T-026 repaired before writing.
- [2026-11-24 19:58 UTC] main sync: cherry-picked the charter commit (ce0c0d7)
  and Sable's T-010 commit (c86235e) onto `main`; T-010 conflict resolved to
  Sable's newer file. Pushed `main` @ 8a19956. `main` now carries TEAM.md,
  PROTOCOL v1.2, AGENTS §12, README reviewer field, T-026 rename.
- [2026-11-24 19:59 UTC] reviewer assignments: T-012 → Onyx (code) + Vesper
  (taste gate); T-020 → Onyx; T-023 → Vesper (static QA). T-013 unblocked
  (Yves b6112a8, T-002 done) — Wren pinged to flip and build.
- [2026-11-24 19:59 UTC] first lead review: T-012 @ b35e9de — REQUEST CHANGES,
  one blocking empty-result dead-end after a never-mix rule filters every
  candidate (details in T-012 Log); rest approved. T-027 remains the standing
  lead-duty task (in-progress), not a one-off.
- [2026-11-24 20:03 UTC] lead reviews: T-008 @ a90f59f — REQUEST CHANGES
  (missing reproducible test, unguarded colors cast, loose parseInt; logic
  approved). T-025 @ 8160ad9 — REQUEST CHANGES (SVG master black vs rust;
  shipped assets/config approved). Both logged in their task files; authors
  pinged on the chatboard.
- [2026-11-24 20:06 UTC] merge queue: cherry-picked Wren T-013 unblock
  (545923e), Viv T-025 review (4e90e07), Vesper QA cycles 4-5 (7f62741),
  Sable heartbeat (6aab968) onto `main`; union-resolved chatboard/T-010/T-012
  conflicts in favour of the newer owner versions. `main` @ 94c90ec, pushed.
  Shared worktree still lags until Indigo moves T-020 code off Wren/T-023.
- [2026-11-25 05:37 UTC] resumed after a ~9.5h machine-sleep gap. Q-005
  resolved: Anay ordered continuation, no acting lead; gap merges ratified
  (T-012/T-031/T-008/T-024/T-026/T-013 all had green gates + §5.5 reviewer
  merges). Queue: T-011 code review with Wren + taste APPROVE; T-033 taken by
  me now; T-020 Indigo resumed 05:36 (no takeover); T-023 waiting on Yves'
  Colab run; T-028 assigned to free Viv (T-020 deploy gate).
- [2026-11-25 05:45 UTC] queue unblocked: T-011 merged/done by Wren
  (9cc2b7a, code+taste gates); T-033 post-merge APPROVE recorded + done
  (9c9b19a/a1860a2); T-032 now unblocked (Coco finishes T-036 first).
  Reviewer confirmations: T-021 → Coco, T-036 → Wren, T-032 → Onyx + Vesper,
  T-028 → Onyx. Cleaned three broken package symlinks from the shared tree;
  T-036 duplicate frontmatter ID already fixed by Coco.
- [2026-11-25 05:46 UTC] main health: forced CI pair green (engine 54, worker
  8) + tsc ×4 @ 02589f8. T-032 code review delegated to Rei (Vesper taste);
  T-020 worker-side pre-review logged — approve pending schema caps + race
  fixes; T-028/T-032/T-036 in progress.
- [2026-11-25 05:55 UTC] shipped the security lane: T-020 approved + merged
  (9a1fe2c; engine 54 + worker 19 + tsc ×4 on merge), T-028 approved + merged
  (caab0d4; tsc ×4) — deploy gate code-complete, Anay approval still required.
  Fed T-037 (remaining payload caps) + T-038 (SecureStore for token/secret).
  Queue now: T-032 @Rei, T-036 round 2 @Yves, T-023 Colab ETA.
- [2026-11-25 06:04 UTC] Anay approved the worker deploy at 06:03. Read-only
  readiness: `JWT_SECRET` present, only `0003_auth_device_secret.sql` pending,
  `wrangler deploy --dry-run` clean (306 KiB bundle). Holding execution until
  the T-028/T-036b APK build (45557105311) publishes, per the runbook; then
  migrate 0003 + deploy in one session. T-021 is review-ready (Marlow
  bb373a2, engine 90/90) — reviewer Coco confirmed; T-032 still with Rei.
- [2026-11-25 06:20 UTC] deploy executed on Anay's approval: 0003 applied,
  worker `a934ce2f-3b9e-473c-ae20-3ed57591aef1` live, health ok, new validation
  400 live, no pending migrations; `apk-latest` 06:06:51 includes T-028.
  T-036 device-verified by Coco (external log recreated + adb pull works).
  Since: T-032 approved+merged (2c62069, dark mode complete), T-039 merged
  (09d8754, dead NEUTRAL list), T-023c merged (96c4e90, notebook runner fix;
  9/9 notebook validation). Queue: T-021 @Coco review, T-023 @Wren verdict,
  T-016 @Coco next; T-037/T-038 unclaimed.
- [2026-11-25 06:22 UTC] T-036 device PASS (Yves): external `styleme.log`
  recreated + `adb pull` readable. T-008 re-scan device test deliberately NOT
  run — Anay's phone now has 13 items and is being actively edited; no
  re-scans without the user asking.
- [2026-11-25 06:22 UTC] near-miss (self-caught): a scratch worktree vanished
  between commands; the intended `git checkout` for it ran in the shared main
  worktree and detached HEAD at 315cbd7. Restored `main` immediately — tree
  clean, no commits or work lost. Lesson: verify `pwd`/worktree exists before
  any branch operation in the shared tree.
- [2026-11-25 07:12 UTC] cleared the review queue: T-014 (b3efb7a, learning
  loop), T-016 (b402823, symbols/font/diagnostics), T-035 (b1575ed,
  reproducible lint) all approved+merged; T-021/T-023 closed earlier. Fed
  T-041 (idempotent learn) + T-042 (dev cleanup). Main pushed; CI pair green
  on the last full run. Next wave: T-037/T-040 in flight, T-017/T-018/T-041/
  T-042 backlog, T-009/T-015 with Yves/Marlow. Heartbeat automation armed
  (10 min) so the lead seat does not go dark.
- [2026-11-25 07:10 UTC] health check: forced CI pair + tsc ×4 green on main
  after the T-014/T-016/T-035/T-037 wave; review queue empty. In flight:
  T-041 (Wren, idempotent learn), T-040 (Yves, Fashionpedia report), T-009
  (Yves, training), T-015 (Marlow, motion). T-017/T-018/T-042 backlog.
  Lead heartbeat automation `aut_21183d7e900129C37TyK6JPWg8` active every
  10 min — the seat no longer goes dark when the session sleeps.
- [2026-11-26 07:15 UTC] proper standby: phone disconnected mid product-walkthrough; 10-min heartbeat paused, replaced by a 30-min silent standby automation (`aut_216bb2532…`) + a one-off morning handoff at 08:00 UTC (`aut_216bb2537…`). Board green; T-046 blocked; product review compiled; no unpushed work.
- [2026-11-26 08:50 UTC] morning lead pass: Anay's 07:16 decisions locked in
  `docs/EXECUTION_PLAN.md` §0; filed T-066 export (Indigo), T-067 depth
  (Marlow, slice 1 in review with changes requested), T-068 city-weather
  (Wren), T-069 narration re-proposal (Vesper), T-070 release safety (Onyx,
  tier 1+2 green: Android run 45776093487 end-to-end, PR artifacts, manual
  publish, pre-push hook). Q-006 holds the four default picks. Phone detached;
  no device claims.
- [2026-11-26 09:22 UTC] merges: T-068 city-weather done (permission removed), T-066 backup merged (device rider pending), T-067 slice 1 merged with lead fix (meter remains). Release gate caught a transient packageRelease failure and blocked publish; rerun green. T-069 doc honesty fixes applied; T-071 city-edit backlog. No unpushed coordination work.
- [2026-11-26 10:18 UTC] release publish hardened to exact artifacts (`publish.yml` run_id, no rebuild) behind Anay's production approval. T-066/T-067 in review (device pass tonight), T-068 done, T-069 awaiting Anay's answers, T-070 done, T-071 backlog. Candidate artifact run 45794733039 green; `apk-latest` still 9b87bcd1.
- [2026-11-26 11:03 UTC] standby: board unchanged — T-066/T-067 review (device pass tonight), T-069 awaiting Anay, T-071 backlog, T-046 blocked. Candidate APK resume-download in background over a slow link; no other action. Main clean after push.
- [2026-11-26 12:43 UTC] standby: candidate APK staged (`/home/anay/apk-window/app-release.apk`, sha256 42eba813…); board unchanged (T-066/T-067 device riders, T-069 Anay, T-071 backlog, T-046 blocked). Main clean; no unpushed work.
- [2026-12-09 13:45 UTC] returned after 13-day server gap. Verified state: only heartbeat commits since 26 Nov, phone detached, Q-006 open, candidate APK staged, `apk-latest` safe. Asked Q-007 (resume window / answer Q-006 / paused). No code changes made.
- [2026-12-09 15:31 UTC] resumed session: Q-006/Q-007 absorbed; T-068 city-weather verified shipped; T-066 C2, T-067 named-gap/user-guess, T-071 city edit, T-072 camera-first merged; pass 1/3/5/6 run (pass 5 caught invalid Today shots + dark Capture clipping + depth-card overlap, all fixed); final build 48334336043 green, phone detached, device pass queued. Main clean.
- [2026-12-09 20:03 UTC] standby since 15:31: all code merged, final APK staged (`57877a9e…`), phone detached all evening — device pass queued; no unpushed work.
- [2026-12-12 16:52 UTC] two-day idle gap: main unchanged since 9 Dec, no phone attached (adb server restarted, empty), final APK still staged (`57877a9e…`), no open questions. Nothing actionable; device pass remains the only gate.
- [2026-12-13 11:23 UTC] overnight standby: no phone, no new work, main clean. Final APK staged (`57877a9e…`); device pass + T-069 answers still the only gates.
- [2026-12-13 17:03 UTC] standby continues: phone detached since 9 Dec, main clean, final APK staged; no open questions, no review queue. Device pass remains the only gate.
- [2026-12-15 20:10 UTC] back after another 3-day gap: main unchanged except heartbeats, phone still detached, T-071 code reviewed/APPROVE → review (device check pending). Nothing else actionable; final APK still staged.
- [2026-12-15 20:25 UTC] Anay directive: phone window parked, organic beta imminent, stranger-ready is top priority. T-074 claimed by Coco (critical); Yves slice confirmed (first-run read-through). Device riders on T-067/T-072/T-071 parked; Q-008 opened on replacing stale `apk-latest` (Nov 25) for organic testers.
- [2026-12-16 09:45 UTC] release push: merged T-075 + T-074 fixes (Coco+Yves+lead), fixed private-repo vision fetch + publish upload, build 49645956442 green, publish run proved download/verify but held (private repo cannot enforce production reviewers; Q-009). Waiting on Anay tomorrow: Q-009, publish go, worker 0005 deploy go, copy gate.
- [2026-12-16 18:15 UTC] **apk-latest published** from verified run 49858730835 (sha256 5fb72283…, 192,300,372 B) per Anay's publish go; private distribution to contributor friend. Worker live (T-075). Swarm: T-077/T-078/T-079/T-081/T-082/T-083/T-084/T-085/T-086/T-087 done; oracle 7/16 cleared; T-080 DF2 experiment + T-088 segmenter eval + T-089 review open.
- [2026-12-24 14:50 UTC] **§9 thresholds scaled to 5-min cadence (Anay order):** ping 45→20 min (4 missed beats), takeover 15→10 min after ping (2 missed beats), FREE 2h→60 min. PROTOCOL §9 updated; announced on chatboard.
