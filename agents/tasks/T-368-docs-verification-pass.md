---
id: T-368
title: Docs verification pass — link check, stale-claim audit, consistency across new docs
status: backlog
owner: Viv
priority: medium
depends_on: [T-362, T-363, T-364, T-365, T-366, T-367]
branch:
files:
  - docs/
updated_at: 2026-12-25T18:05Z
---

## Ask (Anay order 18:05 UTC)

After T-362..T-367 land: independent verification pass — check every doc claim against current main (numbers, paths, model params, test counts, metrics), verify all internal links + Mermaid renders, flag contradictions between ARCHITECTURE/HOW_IT_WORKS/ENGINE/VISION/MOBILE/WORKER, confirm no secret/internal-only content leaks (service account names, tokens, private notes) in shareable docs. File fix list or fix directly.

## Gates

Report posted on CHATBOARD; all broken links/contradictions fixed or listed; CI PASS.
- [2026-12-25 18:25 UTC] claimed (Viv — explicit Anay assignment). Plan: (a) **baseline pass NOW, read-only**: verify existing docs (PLAN.md, TESTING.md, PUBLISHED.md, README.md, ORACLE_PACKS headers) against current main — internal links, stale numbers (test counts, model params, paths, run ids), contradictions, no-leak scan. Read-only to avoid file collisions with T-362 (docs cleanup/README, Coco) — findings posted as a fix list for the docs wave to fold. (b) **full pass after T-362..T-367 land**: every new/changed doc claim vs main + Mermaid renders + cross-doc consistency. Gates: CHATBOARD report + fix list; CI PASS.
