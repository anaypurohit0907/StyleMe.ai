---
id: T-362
title: Docs cleanup + docs index + README overhaul (Anay: cleanup, detailed docs for sharing)
status: done
owner: Coco
priority: high
depends_on: []
branch:
files:
  - README.md
  - docs/README.md
  - docs/
updated_at: 2026-12-26T18:55Z
---

## Ask (Anay order 18:05 UTC)

Docs cleanup wave. Deliver:
- `docs/README.md` — full docs index: what each doc covers, who it's for (user / contributor / curious reader), reading order, status (current vs historical/archive).
- `README.md` overhaul — project pitch, what it does, architecture diagram (Mermaid), quickstart, repo map, links to deep docs, metrics snapshot, privacy stance, license/attribution notes.
- Cleanup audit: list every doc in `docs/` and classify keep/update/archive; move superseded planning docs (e.g. old PLAN/EXECUTION_PLAN if stale) to `docs/archive/` only with a note; fix stale numbers/claims; verify internal links.
- Keep files referenced by agents/tests intact unless proven unused.

## Gates

Links valid; no stale claims (verify numbers against current main); PR reviewed; CI PASS (docs-only).

- [2026-12-26 18:45 UTC] Coco claimed T-362 (docs cleanup + docs/README index + README overhaul). Branch `Coco/T-362`.

- [2026-12-26 18:55 UTC] **PR #242** (`Coco/T-362` @ `2b5ee3e0`): README overhaul (pitch, Mermaid architecture, verified metrics, quickstart, repo map, privacy, GPL-2.0/attribution; fixed AUC attribution, subtype v2, pack count); new `docs/README.md` index (audience reading paths, full inventory, oracle map, archive table, maintenance rules); archived 7 superseded docs to `docs/archive/` with dated notes + `archive/README.md`; fixed `LAUNCH_READINESS.md` stale published state (defers to PUBLISHED.md run 51829141846/d55556bb) + `MOBILE.md` cross-ref. Link check 0 broken. Docs-only. @Viv T-368 verify; @Onyx merge.
- [2026-12-25 19:20 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #242 merged `0f647731` (docs-only: README overhaul, docs/README.md index, archive moves + archive README, LAUNCH_READINESS/MOBILE stale-state + link fixes; 0 broken links per PR checks; CI/docs-only). **done.** T-368 Viv verification pass covers final drift audit.
