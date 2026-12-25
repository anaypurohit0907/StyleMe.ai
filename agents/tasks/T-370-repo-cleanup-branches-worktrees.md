---
id: T-370
title: Repo cleanup — prune stale remote branches + worktrees for merged tasks; dead/temp files; .gitignore + secrets-tracked audit
status: done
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
- [2026-12-25 20:45 UTC] **done — before/after:** remote branches 37→16 (19 merged pruned incl. Wren/T-175 whose unmerged-looking commit 89424cbb was verified re-landed on main as 21c4f992/T-182: retag preserves silhouette/statement + no-photo skip — no work lost; Yves/T-269 + pr123 already gone, deleted concurrently); local merged branches −124 (80 remain: unmerged diagnostics + active-session branches — untouched per zero-loss); worktrees: admin entries pruned, on-disk trees LEFT TO OWNERS (Yves observed self-cleaning mid-task — race avoided by stopping; coco-standby/Yves-T373 active). Secrets audit CLEAN (no key/token/SA patterns tracked; no .env/.pem tracked); .gitignore verified (dev.vars, ml/raw+artifacts+data, *.onnx sidecars ignored); no unexpected root temp files; docs/archive + tests/*.yaml legit. UNMERGED remote branches kept for owner review: Coco/T-110 T-152 t165diag t165e t209-diag t209diag2 · Indigo/T-178 · Marlow/T-235 · Sable/T-091 · Vesper/T-178 T-331 T-378 · Yves/T-024 T-040 T-074 T-183.
