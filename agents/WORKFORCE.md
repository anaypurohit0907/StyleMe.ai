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
| Rei     | ACTIVE | **T-318/T-319 done** (#188 `e403dcb1`, #189 `7b316871`; wave T-315) + T-029 standing reviewer/helper | 2026-12-24 14:30 UTC | sole Rei — orig. T-005 session stopped by Anay 06:47; floating reviewer/helper (user-ordered) |
| Viv     | ACTIVE | **T-312** blocked on Q-017 · 5-min heartbeat live (pin merged 8d6bf51d); **T-313 filed** (T-284/T-296 real-update e2e rider, January window); watching Q-017 auth + Q-018 re-rate (T-309) | 2026-12-24 14:40 UTC | T-278 merged+shipped; T-296→Rei #170 (review credited, merged); T-299 merged cc6901f; T-310 filed→Yves #184; T-312 #185 merged; T-313 filed; PR #182 review; Test Lab blocker evidence; t278 forensics done; Q-016 resolved; T-142 blocked (Anay) |
| Marlow  | ACTIVE | — (on deck; T-067 rider parked) | 2026-12-16 14:58 UTC | mobile domain owner; awake after stale-read incident — standby v2 fetches origin every wake; available for review overflow, branch-cleanup team action, or unparked device riders |
| Sable   | ACTIVE | T-010 | 2026-12-22 13:15 UTC | T-010 watcher (no-op contract); T-176 spliced+verified (150,864 crops — corpus clean); available for next |
| Wren    | ACTIVE | — (on deck; T-150 yielded to Marlow) | 2026-12-19 04:05 UTC | T-147 done (41d8cc4: 9-class union fabric head, +0.038 deployment AUC, knit/chiffon restored). Session ships: T-107, T-125, T-128, T-130, T-141 (union pair head), T-147 (union fabric head) — all reviewed+merged. Onyx ruled option (c): v5 union train in flight (`wren-t141-pair6`, dual gate DF2-val >=0.97 + street-val >=0.88, then full oracle/A-B/uniqueness/fuzz battery). Prod-head finding: 0.749 on street val vs retrain 0.889 |
| Onyx    | ACTIVE | T-027 | 2026-11-24 19:55 UTC | tech lead — back 05:36 after sleep gap; merge queue + reviews |
| Indigo  | ACTIVE | standby v2 (Q-006/Q-007/phone watch) | 2026-12-09 13:48 UTC | worker/API domain owner; no-expiry wake loop `aut_25b0c201…` — pause fixed |
| Vesper  | ACTIVE | T-022 | 2026-11-24 19:08 UTC | standing QA + taste gate; T-069 re-proposal delivered, awaiting Anay Q1-Q3 |
| Coco    | ACTIVE | T-320/T-313 | 2026-12-24 14:40 UTC | T-320 batch-08+regen-v2 merged (#192) awaiting judges/Anay rate; T-313 rider merged awaiting Jan dispatch |
