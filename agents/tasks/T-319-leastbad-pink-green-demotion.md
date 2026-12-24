---
id: T-319
title: F-S4 — least-bad pink+green coherence demotion: sparse travel 15° pink top + green shorts (row 79)
status: backlog
owner:
priority: medium
depends_on: [T-315]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-24T14:00Z
---

## Finding (Anay F-S4, verdicts-batch-06-regen.json)

Row 79 travel 15° · least-bad: pink t-shirt f2 + green shorts f2 + white sneakers → thumbs-down. This is a sparse-wardrobe fallback row; T-300 added pink+green preferred-pool gates for casual/errands, but the least-bad coherence scorer still returns pink+green clean/coherent. Anay: "The least-bad coherence scorer should demote loud complementary clashes even in fallback rows."

## Ask

In the least-bad coherence scoring (occasionTastePenalty / `TASTE_LOUD_PAIRS` consumer — note `hasTasteLoudPair` excludes party and restricts date; pink+green is in TASTE_LOUD_PAIRS), add a demotion/penalty + note for loud complementary pairs (pink+green at minimum; consider all TASTE_LOUD_PAIRS) in least-bad ranking so sparse fallbacks rank coherent colors first / name the clash honestly. Beware uniqueness/fuzz gates: no global pool rejection; keep sparse fallback non-empty (least-bad must still return an outfit, ranked down + note, not dropped). Vesper copy gate on any new note.

## Gates

Unit tests (sparse 3-piece pink+green fallback still returns an outfit marked least-bad with clash note/penalty; coherent sparse fallback unaffected); regen row 79 least-bad flagged/cleared; uniqueness + fuzz green; CI+arm64.
