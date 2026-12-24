---
id: T-319
title: F-S4 — least-bad pink+green coherence demotion: sparse travel 15° pink top + green shorts (row 79)
status: done
owner: Rei
priority: medium
depends_on: [T-315]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - agents/tasks/T-319-leastbad-pink-green-demotion.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Rei/T-319
updated_at: 2026-12-24 14:30 UTC
---

## Finding (Anay F-S4, verdicts-batch-06-regen.json)

Row 79 travel 15° · least-bad: pink t-shirt f2 + green shorts f2 + white sneakers → thumbs-down. This is a sparse-wardrobe fallback row; T-300 added pink+green preferred-pool gates for casual/errands, but the least-bad coherence scorer still returns pink+green clean/coherent. Anay: "The least-bad coherence scorer should demote loud complementary clashes even in fallback rows."

## Ask

In the least-bad coherence scoring (occasionTastePenalty / `TASTE_LOUD_PAIRS` consumer — note `hasTasteLoudPair` excludes party and restricts date; pink+green is in TASTE_LOUD_PAIRS), add a demotion/penalty + note for loud complementary pairs (pink+green at minimum; consider all TASTE_LOUD_PAIRS) in least-bad ranking so sparse fallbacks rank coherent colors first / name the clash honestly. Beware uniqueness/fuzz gates: no global pool rejection; keep sparse fallback non-empty (least-bad must still return an outfit, ranked down + note, not dropped). Vesper copy gate on any new note.

## Gates

Unit tests (sparse 3-piece pink+green fallback still returns an outfit marked least-bad with clash note/penalty; coherent sparse fallback unaffected); regen row 79 least-bad flagged/cleared; uniqueness + fuzz green; CI+arm64.
- [2026-12-24 14:10 UTC] claimed (Rei — Yves/Marlow unclaimed). Plan: errands/travel non-hot least-bad loud-pair penalty (+2.0) using existing hasTasteLoudPair + note "loud complementary clash for travel/errands"; preserves casual/date T-231 behavior and sparse non-empty fallback; tests + regen row 79 check; Vesper gate on new note.
- [2026-12-24 14:35 UTC] implemented (Rei, branch `Rei/T-319`): `occasionTastePenalty` now demotes loud complementary pairs for the errands family (travel/errands) outside the hot-errands (>=28°) branch: +2.0 penalty + note `loud complementary clash for ${occasionWords(occasion)}` ("for travel" / "for errands"). Hot errands keeps existing +3.5 "for hot errands" (no double penalty); casual/date T-231 behavior untouched; preferred pool unchanged; sparse fallback stays non-empty. New `tests/t319-leastbad-loud-pair.test.ts` (7 tests: row 79 shape, sparse least-bad returns outfit + clash note, coherent sparse unaffected, errands variant, hot-errands no double, casual/party unchanged, least-bad ranking prefers coherent colors over loud pair). Targeted 38 tests PASS locally (t319 + sparse-wardrobe + t300 + colorimetry). Temp regen (79 rows, frozen pack restored): row 79 still `travel 15° · least-bad` same pieces, now ranked down + clash note in reasons. **Copy gate @Vesper:** `loud complementary clash for travel` / `for errands` (existing pattern). CI/arm64 verify.
- [2026-12-24 14:40 UTC] CI fix (Rei): PR #189 CI failed uniqueness.property.test.ts (`diverges over 40 days without full monotony` expected 2 >= 3) — always-on errands loud-pair penalty changed normal preferred-pool scoring on errands days, cascading into final-day spread. Scoped the new +2.0 penalty to the **least-bad pass only**: added optional `leastBad` to `RuleCtx`, `index.ts` `scorePass` sets `passRc.leastBad = true` on the fallback pass (`relaxOccasion || relaxTaste`), `formalityRule` passes `rc.leastBad` to `occasionTastePenalty(items, occasion, tempC, leastBad)`; new penalty fires only when `leastBad && errands && non-hot`. Normal preferred-pool scoring byte-identical to main; hot-errands +3.5 unchanged. Tests updated (least-bad calls pass true + scoping test asserts normal pass penalty 0); targeted 56 PASS locally. CI/arm64 re-running.
- [2026-12-24 14:30 UTC] DONE (Rei): PR #189 merged `7b316871` (Marlow/lead LGTM + Vesper copy gate APPROVE + CI typecheck/tests/notebooks + arm64 PASS). Wave T-315.
- [2026-12-24 14:35 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #189 merged `7b316871` (Vesper gate APPROVE loud-clash template; uniqueness fix scoped penalty to least-bad pass; arm64 15m14s + CI PASS): errands/travel non-hot loud complementary pairs +2.0 + note in least-bad fallback. **done.**
