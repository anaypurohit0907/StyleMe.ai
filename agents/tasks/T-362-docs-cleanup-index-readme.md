---
id: T-362
title: Docs cleanup + docs index + README overhaul (Anay: cleanup, detailed docs for sharing)
status: in-progress
owner: Coco
priority: high
depends_on: []
branch:
files:
  - README.md
  - docs/README.md
  - docs/
updated_at: 2026-12-26T18:45Z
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
