---
id: T-250
title: Settings → Tag confidence toggle does not affect the already-mounted Capture review card until app restart
status: done
owner: —
reviewer:
priority: medium
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/capture.tsx
  - agents/tasks/T-250-tag-confidence-setting-stale.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch:
updated_at: 2026-12-23T01:05Z
---

## Finding (T-247 app audit on published 51161004807)

`capture.tsx` reads `metaGet("showTagConfidence")` in a mount-only `useEffect(..., [])` (lines ~107-125). Expo Router tabs keep Capture mounted, so toggling **Settings → Tag confidence** off/on (T-216, writes `metaSet("showTagConfidence")` in `dna.tsx`) does not change the current session's review-card "Tag confidence: N%" line — it only applies after an app restart/capture remount. The setting looks broken live.

## Fix

Refresh `showTagConfidence` on focus (e.g. `useFocusEffect` like dna.tsx) or read meta at review-card render/shoot; keep default-on on absence/failure.

## Acceptance

- Toggle Settings → Tag confidence off → return to Add → next review card hides "Tag confidence: N%"; toggle on → shows again without restart.
- CI + arm64; no new strings.

## Log (append-only)

- [2026-12-23 01:05 UTC] filed from T-247 audit (Rei). Backlog, unassigned.

## Log

- [2026-12-23 01:05 UTC] fixed → **PR #125** (`Coco/T-250` @ `de987870`): mount-only `useEffect` → `useFocusEffect(useCallback(...))` in `capture.tsx` (same pattern as dna.tsx); re-reads `showTagConfidence` on every focus; default-on + alive cleanup kept; no new strings. Needs CI/arm64 + Onyx review; rider re-check t165/t177/t214 after merge.

- [2026-12-23 01:40 UTC] **Handoff/conflict:** Onyx assigned T-250→Viv at 00:58 UTC; Coco claimed at 00:58 before seeing assignment and opened **PR #125** (`Coco/T-250` @ `de987870`; CI typecheck+tests PASS, arm64 pending). Releasing T-250 to Viv — PR #125 can be adopted/merged as-is or Viv can rework. No further Coco edits.

- [2026-12-23 01:22 UTC] **DONE** — PR #125 merged on main (`19bf8bf7`); CI + arm64 PASS. T-250 closed.
- [2026-12-23 01:15 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #125 merged `19bf8bf7` (arm64 11m27s; typecheck+tests PASS; branch cleaned): `useFocusEffect` re-reads `showTagConfidence` on Capture focus (live Settings toggle); 1 file, no strings. **done.**
