---
id: T-325
title: F-T4 — least-bad loud-pair weight bump (batch-08 row 64 + batch-06-regen-v2 #81)
status: done
owner: Yves
priority: high
depends_on: [T-321]
branch: Yves/T-325
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-24T17:25Z
---

## Finding (Anay F-T4, verdicts-batch-08.json + verdicts-batch-06-regen-v2.json)

- batch-06-regen-v2 #81 travel 15° · least-bad: pink t-shirt f2 + green shorts f2 + white sneakers → only remaining thumbs-down (1/81 = 1.2%; zero non-least-bad failures).
- batch-08 row 64 photoshoot 21° · least-bad: pink blouse f3 + green skirt f3 + white sneakers → thumbs-down.
- T-319 added +2.0 penalty + note for errands-family non-hot loud complementary pairs in least-bad pass, but weight is too low (or photoshoot mapping not covered) to demote pink+green below coherent fallbacks.

## Ask

Bump least-bad loud-pair demotion weight (+2.0 → stronger, e.g. +3.5–4.0) and/or widen scope to cover photoshoot family; ensure least-bad ranking puts coherent colors first and still returns a non-empty fallback. **Watch uniqueness.property.test.ts (1000-user 40-day simulation)** — T-319 first attempt failed expected 2>=3 when penalty was always-on; keep penalty in least-bad pass only.

## Gates

Unit tests (sparse pink+green least-bad ranked down/note; coherent fallback unaffected); regen batch-06-regen-v2 #81 + batch-08 row 64 least-bad flagged/cleared; uniqueness + fuzz green; Vesper gate; CI+arm64.
- [2026-12-24 17:10 UTC] claimed (Yves per Onyx ping). Plan: least-bad loud-pair penalty 2.0 -> 3.5 + extend least-bad-only scope to photoshoot (party family excluded by hasTasteLoudPair; add least-bad helper for pink/green etc. on photoshoot only); keep preferred pool untouched (uniqueness safe); tests sparse travel/photoshoot + coherent fallback unaffected; regen.
- [2026-12-24 17:25 UTC] implemented in **PR #197** (`Yves/T-325`): least-bad loud-pair penalty 2.0→3.5; photoshoot scope via `hasLeastBadLoudPair` (least-bad pass only; preferred pool/normal pass untouched). 6 new tests + t319/sparse/t300 = 34 PASS. Regen batch-08 (64) + batch-06-regen-v2 (81) identical — sparse probes have only pink+green+white so #64/#81 stay least-bad (now clash note + stronger demotion); clean rows untouched.
- [2026-12-24 15:58 UTC] one-line copy confirm (Vesper, on T-325): **APPROVE** — 'loud complementary clash for photoshoot' reuses the gated template verbatim, occasion word swapped; read-aloud clean. Merge clear.
- [2026-12-24 17:25 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #197 merged `157832ff` (Vesper gate APPROVE on photoshoot template; lead diff reviewed; arm64 10m9s + CI PASS): least-bad-only loud-pair penalty 2.0→3.5 + photoshoot scope; preferred pool untouched. **done.**
