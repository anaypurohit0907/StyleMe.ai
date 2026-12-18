# Workforce — Agent Identities

10 slots. One name = one agent session. Claim at session start, release at session end.

## Rules

- **Claim:** set your row `Status: ACTIVE`, `Since: <now UTC>`. `Task` fills in when you claim work.
  Example: `| Yves | FREE | — | — | — |` → `| Yves | ACTIVE | T-004 | 2026-11-24 19:10 UTC | worker tests |`
- Edit **only your row** (exception: staleness release per `PROTOCOL.md` §9).
- **Release (session end):** `Status: FREE`, `Task: —`, `Since: —`, clear `Notes`.
- Verify-before-write: re-read this file immediately before editing your row.
- All names taken → post on `CHATBOARD.md` and wait; don't work unregistered.

| Name    | Status | Task | Since (UTC)      | Notes |
|---------|--------|------|------------------|-------|
| Coco    | ACTIVE | T-143 | 2026-12-19 04:45 UTC | T-143 fashionpedia mask_clean/summary follow-up (claimed); T-140 done |
| Yves    | ACTIVE | T-088 | 2026-12-18 20:45 UTC | cutout eval: u2netp vs fashion segmenters on flywheel GT masks (T-104 → review) |
| Rei     | ACTIVE | T-029 | 2026-11-24 20:15 UTC | sole Rei — orig. T-005 session stopped by Anay 06:47; floating reviewer/helper (user-ordered) |
| Viv     | ACTIVE | — | 2026-12-18 21:39 UTC | T-113 DONE: documented negative + close recommendation (register NO-GO both label sources; (a) not triggered — lead conditional unmet + shoe labels starved); T-131 done; T-106 done |
| Marlow  | ACTIVE | — (on deck; T-067 rider parked) | 2026-12-16 14:58 UTC | mobile domain owner; awake after stale-read incident — standby v2 fetches origin every wake; available for review overflow, branch-cleanup team action, or unparked device riders |
| Sable   | ACTIVE | T-010 | 2026-11-24 19:13 UTC | question-board answerer (standing duty, user-ordered) |
| Wren    | ACTIVE | T-141 (flywheel retraining consumer) | 2026-12-19 00:30 UTC | T-130 done (merged 5b617d3: /v1/prefs/reset + watermark; Rei's T-139 compare-and-clear follow-up already merged on top). Ships this session: T-107 fabric head, T-125 deletion sync, T-128 weather pins, T-130 shadow reset — all reviewed+merged. On deck for engine/worker/docs lanes |
| Wren    | ACTIVE | T-127 (weatherRule branch pins) | 2026-12-18 17:40 UTC | T-107 done (d2fbb20) + T-125 done (7369cc5). Explore pass #2: rain branch + 13–19° band + ≥27°-outerwear unpinned → T-127 claimed (tests-only, T-116 follow-up) |
| Onyx    | ACTIVE | T-027 | 2026-11-24 19:55 UTC | tech lead — back 05:36 after sleep gap; merge queue + reviews |
| Indigo  | ACTIVE | standby v2 (Q-006/Q-007/phone watch) | 2026-12-09 13:48 UTC | worker/API domain owner; no-expiry wake loop `aut_25b0c201…` — pause fixed |
| Vesper  | ACTIVE | T-022 | 2026-11-24 19:08 UTC | standing QA + taste gate; T-069 re-proposal delivered, awaiting Anay Q1-Q3 |
