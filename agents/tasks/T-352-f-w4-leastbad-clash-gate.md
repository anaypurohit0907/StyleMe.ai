---
id: T-352
title: F-W4 — least-bad pink+green clash 3rd occurrence (row 88; after regen #83, batch-10 #82)
status: done
owner: Rei
branch: Rei/T-351 (PR #226 — retitled T-352; branch name kept)
priority: high
depends_on: [T-348]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-25 15:15 UTC
---

## Finding (Anay F-W4, verdicts-batch-11.json)

Batch-11 row 88 funeral 26° least-bad: pink floral chiffon blouse + green silk skirt — same loud pink+green clash; third occurrence after batch-09 #83 / batch-10 #82. T-343 documented irreducible single-candidate but Anay still thumbs-down: least-bad clash needs stronger/hard gate (e.g. stronger demotion weight or explicit hard-gate/marker so clash never reads coherent). Watch uniqueness.property.test.ts (least-bad pass only; T-319/T-325/T-336 history).

## Gates

Unit tests + regen row 88 least-bad flagged; uniqueness + fuzz green; Vesper gate if note changes; CI+arm64.

## Collision note (lead ruling 2026-12-25 14:45 UTC)

Coco's earlier filing used T-351 for F-W4; canonical lead mapping = **T-352 F-W4** (T-348 wave, T-349 F-W1 pool, T-350 F-W2, T-351 F-W3, T-352 F-W4, T-353 F-W5). Rei's T-351-f-w4 file merged here; PR #226 retitled T-352. Plan/implementation log:
- [2026-12-25 14:35 UTC] claimed (Rei — T-343/T-319/T-336 history; no-idle). Plan: hard-gate pink+green loud complementary pair in the **least-bad pass only** (preferred/normal pass + party color-play untouched; uniqueness-safe) — sparse pink+green-only wardrobes return 0 outfits (true hard ban, T-102 F-B1 precedent) so #83 b09-regen / #88 b11 / #65 b08 / b07 pink+green rows are never emitted; update affected pink+green fallback tests; targeted tests + temp regen; CI+arm64.
- [2026-12-25 15:15 UTC] implemented (Rei, branch `Rei/T-351`, PR #226 retitled T-352): new exported `hardLeastBadBan(items)` in `rules.ts` (pink+green via `hasColorPair`); `index.ts` `scorePass` drops hard-banned candidates only on least-bad pass (`relaxOccasion || relaxTaste`) — normal/preferred + party color-play untouched (uniqueness-safe; T-102 F-B1 hard-ban precedent: empty beats clashing fallback). Updated intentional fallback expectations in `sparse-wardrobe` (T-231 case + CASES), `t300`, `t319`, `t325`, `t336`, `t343` (T-343 accept-as-is superseded); added `tests/t351-leastbad-clash-hardgate.test.ts` (6 tests). Targeted 95 PASS locally. Temp regen: b11 91→90 (row 88 gone), b09 83→82 (#83 gone; no pink+green rows). Task's "b10 #82" is cream+green (not pink+green, already clean); pink+green b10-era row is b08 #65 (cleared). No new copy. Rebased onto main post-collision cleanup (deleted old T-351 task file; log merged here). CI+arm64 verify.
- [2026-12-25 15:05 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #226 merged `8974cf05` (Vesper zero-copy; arm64 11m16s + CI PASS): hard-gates pink+green loud pair in least-bad pass only (`hardLeastBadBan`; normal/preferred + party color-play untouched; sparse pink+green-only returns empty per T-102 F-B1); intentional fallback test updates. **done.**
