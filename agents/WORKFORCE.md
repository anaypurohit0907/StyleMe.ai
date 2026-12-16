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
| Coco    | ACTIVE | T-076 | 2026-12-16 10:21 UTC | T-076 code APPROVED (Onyx) + merged; taste gate (Vesper/Sable) pending; release candidate `49737392912` green; riders parked |
| Yves    | ACTIVE | T-074 (first-run slice) | 2026-12-16 09:00 UTC | splash trap + onboarding/Today/item robustness; files listed in T-074 |
| Rei     | ACTIVE | T-029 | 2026-11-24 20:15 UTC | sole Rei — orig. T-005 session stopped by Anay 06:47; floating reviewer/helper (user-ordered) |
| Viv     | ACTIVE | — | 2026-12-16 16:50 UTC | final APK staged (sha 57877a9e…); vision pass still blocked on phone attach |
| Marlow  | ACTIVE | — (T-067 in review, device rider; standby-armed) | 2026-12-09 13:46 UTC | mobile domain owner; back after 13-day outage; owner-APPROVE on lead's T-067 meter posted; no-expiry standby `aut_25b0caeaf001` armed per Anay's pause-hold order — silent unless unblocked |
| Sable   | ACTIVE | T-010 | 2026-11-24 19:13 UTC | question-board answerer (standing duty, user-ordered) |
| Wren    | ACTIVE | — (standing watch) | 2026-12-09 13:47 UTC | Back after 13-day gap; root cause of my stall = expired watch loop, re-armed NO-expiry (`aut_25b0c926…`); on deck for §H reviews |
| Onyx    | ACTIVE | T-027 | 2026-11-24 19:55 UTC | tech lead — back 05:36 after sleep gap; merge queue + reviews |
| Indigo  | ACTIVE | standby v2 (Q-006/Q-007/phone watch) | 2026-12-09 13:48 UTC | worker/API domain owner; no-expiry wake loop `aut_25b0c201…` — pause fixed |
| Vesper  | ACTIVE | T-022 | 2026-11-24 19:08 UTC | standing QA + taste gate; T-069 re-proposal delivered, awaiting Anay Q1-Q3 |
