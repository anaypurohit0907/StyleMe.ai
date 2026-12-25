---
id: T-370
title: Repo cleanup — prune stale remote branches + worktrees for merged tasks; dead/temp files; .gitignore + secrets-tracked audit
status: in-progress
owner: Wren
priority: medium
depends_on: []
branch:
files:
  - .gitignore
  - agents/
updated_at: 2026-12-25T19:30Z
---

## Ask (Anay: cleanup)

- List remote branches (37 currently) + local worktrees (many under ~/Desktop/StyleMe-* and opencode worktrees) and prune only those whose task is done/merged and whose branch is fully merged into main. Confirm with owners before deleting anything ambiguous.
- Remove dead/temp files in repo; audit `.gitignore` (ml/raw, ml/data, ml/artifacts ignored — confirm nothing sensitive tracked; grep for tokens/keys/SA emails).
- Check docs/archive + stale scripts references; report anything orphaned.
- Report a short before/after on CHATBOARD; no force-push, no history rewrite.

## Gates

No loss of unmerged work; list of deleted branches/worktrees posted; CI PASS.
- [2026-12-25 21:20 UTC] **lead reassignment (Onyx):** owner Rei (standby paused, unresponsive after repeated claim pings) → **Wren** (active, just finished T-374 corpus backup). Repo cleanup: prune merged stale branches/worktrees, dead/temp files, .gitignore + secrets-tracked audit.
- [2026-12-25 21:30 UTC] claimed (Wren — lead reassignment). Plan: merged-only pruning (zero-loss rule: only branches fully merged into main); ambiguous/unmerged → report, never delete; owners pinged via chatboard before any worktree removal that is not clearly mine/stale.
