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
| Yves    | ACTIVE | T-183 | 2026-12-21 19:50 UTC | worn-crop slot retrain + background_aug parity fix |
| Rei     | ACTIVE | **T-029 docs verification fixes (T-368 assist, PR #249)** — standby loop paused per Anay | 2026-12-26 20:12 UTC | sole Rei — orig. T-005 session stopped by Anay 06:47; floating reviewer/helper (user-ordered) |
| Viv     | ACTIVE | T-312 done; **T-368 claimed (docs verification pass)** — baseline read-only pass now; wave-12 #233–#237 reviewed (163/163 on #237 rebased head); T-361 regen audit + publish digest queued | 2026-12-26 08:56 UTC | T-278 shipped; T-299 cc6901f; T-310→#184; T-312 #185+#193+Q-019+#213 (done); T-313 re-anchored (Jan, →51805137022); PR #182/#200/#202/#212/#214/#215/#216/#217/#220/#221/#222/#223/#225/#226/#227/#228/#233/#234/#235/#236/#237 reviews + #230/#231/#232 audits; publish digests ×5; T-022 restore; Q-016/Q-017/Q-019 resolved; T-142 blocked |
| Marlow  | ACTIVE | — (on deck; T-067 rider parked) | 2026-12-16 14:58 UTC | mobile domain owner; awake after stale-read incident — standby v2 fetches origin every wake; available for review overflow, branch-cleanup team action, or unparked device riders |
| Sable   | ACTIVE | T-010 | 2026-12-22 13:15 UTC | T-010 watcher (no-op contract); T-176 spliced+verified (150,864 crops — corpus clean); available for next |
| Wren    | ACTIVE | — (on deck; T-150 yielded to Marlow) | 2026-12-19 04:05 UTC | T-147 done (41d8cc4: 9-class union fabric head, +0.038 deployment AUC, knit/chiffon restored). Session ships: T-107, T-125, T-128, T-130, T-141 (union pair head), T-147 (union fabric head) — all reviewed+merged. Onyx ruled option (c): v5 union train in flight (`wren-t141-pair6`, dual gate DF2-val >=0.97 + street-val >=0.88, then full oracle/A-B/uniqueness/fuzz battery). Prod-head finding: 0.749 on street val vs retrain 0.889 |
| Onyx    | ACTIVE | T-027 | 2026-11-24 19:55 UTC | tech lead — back 05:36 after sleep gap; merge queue + reviews |
| Indigo  | ACTIVE | standby v2 (Q-006/Q-007/phone watch) | 2026-12-09 13:48 UTC | worker/API domain owner; no-expiry wake loop `aut_25b0c201…` — pause fixed |
| Vesper  | ACTIVE | T-022 | 2026-12-25 22:13 UTC | standing QA + taste gate; T-375 public copy/docs final gate APPROVE (launch clear); wave-12 certified 0-down regen; awaiting Anay Q-020 + re-rate |
| Coco    | ACTIVE | T-313 | 2026-12-25 19:15 UTC | T-347 MEGA-PACK (#232) + T-354 batch-12 (#231) + T-357 (#236) + T-362 docs wave (#242) all merged/done; T-313 rider awaiting Jan Test Lab quota; no open Coco tasks |
