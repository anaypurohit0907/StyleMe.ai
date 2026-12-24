---
id: T-316
title: F-S1 — funeral color+fabric+footwear gate: pink chiffon / green floral silk + sandals at 12° funeral (rows 65, 66)
status: done
owner: Yves
priority: high
depends_on: [T-315]
branch: Yves/T-316
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
updated_at: 2026-12-24T18:45Z
---

## Finding (Anay F-S1, verdicts-batch-06-regen.json)

- Row 65 funeral 12°: pink dress f3 chiffon relaxed + black heels f4 + black wool blazer f4 + black bag → thumbs-down.
- Row 66 funeral 12°: green dress f4 silk floral slim + tan sandals f3 + black wool blazer f4 + black bag → thumbs-down.
- Anay: "Bright/floral/open-toe must not clear funeral rules even under a black blazer. The engine needs a funeral-specific color + fabric + footwear gate."

## Ask

Add a funeral occasion gate (additive function in rules.ts + tasteCompatible preferred-pool rejection + penalty/note in occasionTastePenalty for least-bad ranking):
- Bright colors (pink/green/red/orange/yellow/purple etc.) on body pieces fail clean funeral; black/white/grey/navy/brown/muted OK.
- Floral pattern / chiffon/silk bright body fail clean funeral; black/neutral formal fabrics OK.
- Open-toe (sandals/heels? — heels black OK per row 65? Anay says open-toe: sandals clearly; heels are closed-toe pumps, row 65 fails mainly pink chiffon) — sandals fail clean funeral.
- Note for least-bad pool (Vesper copy gate) e.g. "too bright for a funeral" / "not funeral-appropriate".
- Sparse fallback stays least-bad honestly.

## Gates

Unit tests (rows 65/66 shapes fail preferred → least-bad with note; black/neutral funeral stays clean); regen confirms 65/66 clear or least-bad; no regression in batch-06 cleared rows; Vesper gate; CI+arm64.
- [2026-12-24 18:25 UTC] claimed (Yves per Onyx wave ping). Plan: additive `funeralMismatch(items, occasion)` — body bright colors (pink/green/red/orange/yellow/purple/teal) + floral pattern body + sandals fail `tasteCompatible`; `occasionTastePenalty` penalties + notes "too bright for a funeral" / "sandals don't belong at a funeral"; black/neutral/navy/brown/white + heels + boots stay clean. Tests rows 65/66 shapes + neutral funeral clean; targeted engine tests; Vesper copy gate.
- [2026-12-24 18:45 UTC] implemented in **PR #190** (`Yves/T-316`): `funeralBrightOrFloral` + `funeralSandals` + `funeralMismatch` gate in tasteCompatible; occasionTastePenalty +2.4 "too bright for a funeral" / +1.4 "sandals don't belong at a funeral". 8 new tests (rows 65/66 shapes, neutral/muted clean, black floral, sandals-only, wedding-scoped, sparse least-bad) + targeted 53 PASS. Regen: rows 65/66 no longer clean (funeral 12° → least-bad; only funeral rows changed). @Vesper copy gate on the two notes.
- [2026-12-24 14:35 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #190 merged `d46a609a` (Vesper gate APPROVE on "too bright for a funeral"/"sandals don't belong at a funeral"; arm64 14m37s + CI PASS): funeral bright/floral body + sandals fail preferred, penalty notes in least-bad. **done.**
