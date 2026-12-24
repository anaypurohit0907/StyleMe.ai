---
id: T-318
title: F-S3 — stay-home footwear ceiling: black leather boots at stay-home 21° (row 54)
status: done
owner: Rei
priority: high
depends_on: [T-315]
files:
  - packages/engine/src/rules.ts
  - packages/engine/tests/
  - agents/tasks/T-318-stayhome-footwear-ceiling.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch: Rei/T-318
updated_at: 2026-12-24 14:30 UTC
---

## Finding (Anay F-S3, verdicts-batch-06-regen.json)

Row 54 stay-home 21°: cream knit sweater relaxed + grey wool trousers + black leather boots f3 → thumbs-down. `stayHomeOverdressed` (T-300) catches shoes with formality ≥4 or subtype heels, but **boots at f3** pass. Anay: "Boots are outdoor footwear — the stay-home ceiling needs a footwear component (boots/heels dropped or least-bad)."

## Ask

Extend `stayHomeOverdressed` (or add stay-home footwear check) to include boots (subtype boot/boots) and heels — route to least-bad pool + penalty note (Vesper copy gate, e.g. "boots aren't for staying in" / existing "too dressed up for staying in"). Slippers/sneakers/sandals? — stay-home comfy footwear OK (sneakers/slippers/sandals clean); boots/heels fail. Ensure stay-home clean rows remain (sweater+wool trousers+sneakers etc.).

## Gates

Unit tests (boots stay-home fail preferred → least-bad; heels still fail; sneakers stay clean; row 54 shape); regen row 54 clears/least-bad; no regression batch-06; Vesper gate; CI+arm64.
- [2026-12-24 13:55 UTC] claimed (Rei). Extend `stayHomeOverdressed` footwear to boots (subtype boot/boots) any formality; penalty + note "boots aren't for staying in"; sneakers/sandals stay clean; heels keep existing note. Tests + regen check row 54; Vesper gate on 1 new note.
- [2026-12-24 14:05 UTC] implemented (Rei, branch `Rei/T-318`): `stayHomeOverdressed` now fails boots (subtype boot/boots regex) at any formality in addition to heels/f4 shoes; `occasionTastePenalty` stay-home adds +1.0 for boots with note **"boots aren't for staying in"** (heels/f4 keep "too dressed up for staying in"; no double note for boots f4). Sneakers/sandals stay clean. New `tests/t318-stayhome-footwear.test.ts` (4 tests incl row 54 shape); targeted 25 tests PASS locally. **Regen check:** row 54 now `navy sweater + jeans + canvas sneakers` (clean; boots row cleared); 78-row temp regen, frozen pack restored/untouched. **Copy gate @Vesper:** "boots aren't for staying in". CI/arm64 verify.
- [2026-12-24 14:30 UTC] DONE (Rei): PR #188 merged `e403dcb1` (Marlow/lead LGTM + Vesper copy gate APPROVE + CI typecheck/tests/notebooks + arm64 PASS). Wave T-315.
- [2026-12-24 14:35 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #188 merged `e403dcb1` (Vesper gate APPROVE "boots aren't for staying in"; arm64 11m59s + CI PASS): boots any formality + heels/f4 fail stay-home preferred, +1.0 boots note. **done.**
