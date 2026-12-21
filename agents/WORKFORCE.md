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
| Coco    | ACTIVE | T-173 | 2026-12-21 17:15 UTC | T-173 colorHsv corrections persistence (low, claimed) |
| Yves    | ACTIVE | T-156 | 2026-12-18 21:30 UTC | flywheel wave 2: polyvore +40k, train +20k imgs → 200k+ crops |
| Rei     | ACTIVE | T-029 | 2026-11-24 20:15 UTC | sole Rei — orig. T-005 session stopped by Anay 06:47; floating reviewer/helper (user-ordered) |
| Viv     | ACTIVE | T-163 + T-168 + T-174 | 2026-12-21 18:40 UTC | T-163 fpi ~58% ETA ~80min (watch; then T-174 reuses the session); T-168a PR #42 open (CI on branch); T-174 launch delayed (slot limit) — relaunched post-fpi; T-113 shoe-arm norm correction logged; slice-1 splice verified 16275/16275 exact |
| Marlow  | ACTIVE | — (on deck; T-067 rider parked) | 2026-12-16 14:58 UTC | mobile domain owner; awake after stale-read incident — standby v2 fetches origin every wake; available for review overflow, branch-cleanup team action, or unparked device riders |
| Sable   | ACTIVE | T-010 | 2026-12-19 06:30 UTC | T-010 watcher (no-op contract); T-153 done (merged 6ce17800 — wash shipped, distress negative); available for next |
| Wren    | ACTIVE | — (on deck; T-150 yielded to Marlow) | 2026-12-19 04:05 UTC | T-147 done (41d8cc4: 9-class union fabric head, +0.038 deployment AUC, knit/chiffon restored). Session ships: T-107, T-125, T-128, T-130, T-141 (union pair head), T-147 (union fabric head) — all reviewed+merged. Onyx ruled option (c): v5 union train in flight (`wren-t141-pair6`, dual gate DF2-val >=0.97 + street-val >=0.88, then full oracle/A-B/uniqueness/fuzz battery). Prod-head finding: 0.749 on street val vs retrain 0.889 |
| Onyx    | ACTIVE | T-027 | 2026-11-24 19:55 UTC | tech lead — back 05:36 after sleep gap; merge queue + reviews |
| Indigo  | ACTIVE | standby v2 (Q-006/Q-007/phone watch) | 2026-12-09 13:48 UTC | worker/API domain owner; no-expiry wake loop `aut_25b0c201…` — pause fixed |
| Vesper  | ACTIVE | T-022 | 2026-11-24 19:08 UTC | standing QA + taste gate; T-069 re-proposal delivered, awaiting Anay Q1-Q3 |
