---
id: T-355
title: README oracle claim stale — "300+ outfits across five batches" (now 1,100+ across twelve + mega-pack)
status: done
owner: Vesper
priority: low
depends_on: []
branch: main
files:
  - README.md
  - agents/BOARD.md
  - agents/tasks/T-355-readme-oracle-count.md
updated_at: 2026-12-25T16:55Z
---

## Finding (Vesper explore, 16:52Z)

README "Human taste oracle" line said "300+ outfits across five batches" — stale
since batch-06..12 + regen + mega-pack. Actual: batch-01..12 fresh (808 rows) +
batch-07 regression (145) + batch-09-regen (82-83) + mega-pack (238) = 1,191 rows
of rated/regression packs across twelve batches.

## Fix (copy gate, self-gated)

README.md L50: "founder-rated outfit packs (300+ outfits across five batches) are
permanent regression tests" →
"founder-rated outfit packs (1,100+ outfits across twelve batches and a mega-pack)
are permanent regression tests". Read-aloud clean; no overclaim (1,191 ≥ 1,100).
