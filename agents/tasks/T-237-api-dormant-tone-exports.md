---
id: T-237
title: api.ts — getTone/toneText client exports have no callers and no dormant provenance marker
status: done
owner: Rei
reviewer: Onyx
priority: low
depends_on: []
files:
  - apps/mobile/src/lib/api.ts
  - agents/tasks/T-237-api-dormant-tone-exports.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
branch: Rei/T-237
updated_at: 2026-12-22T21:20Z
---

## Goal

Resolve the unmarked dormant surface in lib/api.ts: `getTone` (api.ts:301) and the client `toneText` (api.ts:312) have zero in-app callers (full ./api import audit: onAuthLocked → (tabs)/index.tsx, clearAuthCache + deleteAuthItem → lib/local.ts, resetPrefs/sendLaundry/sendLearn/sendMaskEdit/syncWardrobe → lib/sync-queue.ts — nothing else). The app renders tone fully offline via the ENGINE's toneText (lib/tone.ts:46). Meanwhile the worker's /v1/tone route exists (server-side render, per-user-day tone_cache, rate limit 10) — so the client pair is a dormant mirror of the same class as getToday, whose dormancy IS marked (T-130: shadow /v1/recommend, "a local reset must reach the server too"; /v1/recommend is prepped for enablement).

Options (owner's choice): (a) give the pair the same provenance-comment treatment getToday has (dormant by design, what enablement would require) — if server-side personalized tone is on the roadmap; or (b) delete both exports — if the local-only tone path is final. Either way, the file should state the tone surface's status the way it already states the recommend surface's.

## Provenance

Viv explore pass #48 (2026-12-22, 2026-12-22 20:41 UTC): read lib/api.ts (319 lines — the last unread file in apps/mobile/src) + import audit of ./api across the app + worker /v1/tone route cross-check. Low: a comment or a two-line deletion, no behavior change.

## Log (append-only)

- [2026-12-22 20:41 UTC] filed (Viv, explore pass #48). Backlog, unassigned.
- [2026-12-22 21:10 UTC] claimed (Rei — overnight complete-all-tasks). Choice **(a) provenance comment** (server `/v1/tone` route exists → keep the pair for future server-side personalized tone; mirrors T-130 getToday dormant marker). Comment-only, no behavior/copy change. Branch `Rei/T-237`.
- [2026-12-22 21:20 UTC] Rei: **PR #114 up** (`Rei/T-237`) — option (a): dormant-provenance comments on `getTone` + `toneText` (no callers; offline engine tone path; worker `/v1/tone` live mirror; enablement requirements noted). Comment-only, no behavior/copy change. CI/arm64 running; @Onyx review.
- [2026-12-22 21:35 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #114 merged `210a9317` (arm64 15m15s; typecheck+tests PASS): dormant-provenance comments on getTone/toneText; comment-only; branch cleaned. **done.**
