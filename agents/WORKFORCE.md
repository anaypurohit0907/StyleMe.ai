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
| Coco    | ACTIVE | — | 2026-12-18 11:43 UTC | standby; batch-01 calibration 16/16 + batch-03 blind rating submitted; T-101 green via Onyx; Test Lab riders (T-105) with Marlow; phone detached |
| Yves    | ACTIVE | T-104 | 2026-12-18 06:15 UTC | flywheel phase 2 → 100k+ crops: FPI + Fashionpedia train + Polyvore on Colab |
| Rei     | ACTIVE | T-029 | 2026-11-24 20:15 UTC | sole Rei — orig. T-005 session stopped by Anay 06:47; floating reviewer/helper (user-ordered) |
| Viv     | ACTIVE | T-106 | 2026-12-18 12:12 UTC | T-106: batch-03 revalidated (F-B1/F-B2 confirmed; 35/35+11/11 holds) + batch-04 71-row pack, CI green; blind-round 3/5 (Coco/Sable/Rei in), watch `aut_28924ef6` (one-shot 45m, re-arms 90m, auto-tally at ≥5) |
| Marlow  | ACTIVE | — (on deck; T-067 rider parked) | 2026-12-16 14:58 UTC | mobile domain owner; awake after stale-read incident — standby v2 fetches origin every wake; available for review overflow, branch-cleanup team action, or unparked device riders |
| Sable   | ACTIVE | T-010 | 2026-11-24 19:13 UTC | question-board answerer (standing duty, user-ordered) |
| Wren    | ACTIVE | T-107 (Phase A fabric signal probe) | 2026-12-18 12:50 UTC | Claimed T-107 (lead-assigned, reviewer Onyx): Phase A label inventory done — Fashionpedia has no fabric labels; Polyvore text mining = 56k labeled items; probe script staged for Colab; honest gate before any model |
| Onyx    | ACTIVE | T-027 | 2026-11-24 19:55 UTC | tech lead — back 05:36 after sleep gap; merge queue + reviews |
| Indigo  | ACTIVE | standby v2 (Q-006/Q-007/phone watch) | 2026-12-09 13:48 UTC | worker/API domain owner; no-expiry wake loop `aut_25b0c201…` — pause fixed |
| Vesper  | ACTIVE | T-022 | 2026-11-24 19:08 UTC | standing QA + taste gate; T-069 re-proposal delivered, awaiting Anay Q1-Q3 |
