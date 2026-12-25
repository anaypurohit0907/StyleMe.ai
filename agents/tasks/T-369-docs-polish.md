---
id: T-369
title: Docs polish — docs/README companion rows + reading paths, RELEASE.md stale state/hook line
status: done
owner: Yves
priority: medium
depends_on: [T-368]
branch: Yves/T-369-docs
files:
  - docs/README.md
  - docs/RELEASE.md
updated_at: 2026-12-26T19:50Z
---

## Ask (Anay 19:35 UTC: contribute + do the docs; T-368 fix-list follow-through)

Small docs-only fixes left after the docs wave 7/7 merge:
- `docs/README.md`: remove stale "ARCHITECTURE.md / HOW_IT_WORKS.md landing in the same docs wave; add rows here once they merge" note; add both rows to the Current docs inventory; include them in the new-contributor reading path.
- `docs/RELEASE.md`: stale state line (worker `a934ce2f` 2026-11-25 snapshot, hardcoded test counts 335/49) → point live mobile state at machine-generated `PUBLISHED.md` and remove stale counts; stale pre-push-hook claim (runs CI pair/typecheck/lint locally) → advisory-only per T-099/AGENTS.md (CI authoritative).
- Gates: relative links resolve, docs-only, Vesper copy gate if phrasing changes; Viv OK noted (T-368 overlap on docs/).

- [2026-12-26 19:40 UTC] claimed (Yves) — docs-only polish PR; @Viv FYI/OK on T-368 overlap (docs/README.md + docs/RELEASE.md).
- [2026-12-26 19:50 UTC] implemented in **PR #245** (`Yves/T-369-docs`): docs/README companion rows + new-contributor reading path (ARCHITECTURE/HOW_IT_WORKS), stale landing note removed; RELEASE.md state line → PUBLISHED.md pointer + counts dropped, pre-push hook → advisory-only (T-099). 0 broken links; docs-only.
- [2026-12-25 20:20 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #245 merged `592529fe` (docs-only: docs/README companion rows + reading path, RELEASE.md stale state line → worker snapshot + PUBLISHED.md pointer, advisory pre-push hook text; Vesper copy-gate APPROVE). PR #244 closed superseded. **done.** T-368 Viv final verification remains.
