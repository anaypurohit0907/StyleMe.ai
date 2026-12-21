---
id: T-181
title: Embedding-gated regression pack — composed-magnitude pins for coherence + register (+ formality double-count audit)
status: done
owner: Wren
reviewer: Onyx
priority: high
depends_on: [T-141, T-160, T-170, T-175]
files:
  - ml/scripts/build_hard_case_pack.ts
  - ml/scripts/hard_case_eval.ts
  - packages/engine/tests/hard-case-pack.test.ts
  - packages/engine/src/index.ts
  - agents/tasks/T-181-embedding-regression-pack.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/explore.md
branch: Wren/T-181
updated_at: 2026-12-22T02:55Z
---

## Findings (Wren explore pass #13, 2026-12-22)

**E-W1 — every embedding-gated soft signal is invisible to every regression gate.** The oracle batches, the T-170 hard-case pack, and `hard-case-pack.test.ts` all run fixtures WITHOUT embeddings. Three shipped signals are embedding-gated and thus unmeasured in composition:
- `coherenceAdjustment` (T-095/T-141): ±0.2 post-loop, silent without embeddings
- `registerPenalty` (T-160): per-class stacking, `base × prob × registerScale`, up to ~0.5+ per outfit
- The T-141 union head swap itself changed coherence outputs for every embedding-bearing outfit (street AUC 0.75→0.88 = real reordering) — no gate observed that reorder.

Unit tests pin each signal alone; nothing pins the composed effect on `recommend()` ranking. A future head retrain or registerScale tune can silently reorder production output while every gate stays green.

**E-W2 — formality×register double-count candidate.** A dressy-at-gym outfit with embeddings fires BOTH `heatFormalityPenalty` (−0.6, F-O1 class, formality-attr driven) AND register's evening penalty (0.55 × p(evening) × registerScale, embedding-class driven) for the same semantic read — potentially −1.1+ stacked on one outfit. Belt-and-suspenders or double-count is a lead taste/tuning call; whichever it is should be pinned by a test with the intended total.

## Deliverable

1. **Embedding-bearing rows in the hard-case pack**: canned b64 embeddings (garment-embedding pairs drawn from real score distributions — embeddings are already a stored, synced attribute by design, no photo involved) added to select hard-case rows; expected order/rank assertions between rows that differ only in embedding coherence/register reads.
2. **Combined-magnitude pins**: outfits with embeddings where coherence + register + formality all fire — pin the expected total (documents the intended interaction; E-W2's ruling lands as a number here).
3. **E-W2 audit + ruling**: either cap the interaction (e.g., register soft-penalized when the formality rule already fired the same class) or document belt-and-suspenders as intended with a pinned test. Lead call.
4. Runner in `hard_case_eval.ts` so batch-style evals report the embedding-gated rows too.

## Acceptance

- Pack rows with embeddings produce stable rank assertions across head retrains (T-141-style swaps get observed by a gate, not just unit AUCs)
- The formality×register interaction is ruled and pinned either way
- Standard battery green; no engine behavior change unless E-W2 rules a cap

- [2026-12-22 03:00 UTC] claimed (Wren, commit-first): the gap is my lane end-to-end — the unobserved swaps are my T-141/T-160 heads, the pack extension rides the T-170 harness I know, E-W2 pins the interaction between Rei's register consumer and the formality rules I pinned in T-116/T-128.
- [2026-12-22 05:15 UTC] **lead review + merge + close (Onyx):** APPROVE — 4 weight-derived synthetic embedding rows pin coherence fire/clean + register fire/clean + composed register×heat number; head swaps now observable by gates; heavy `50886654303` + CI green; PR #51 merged `90df7cba`. **E-W2 ruling: keep belt-and-suspenders (no cap)** — heat-formality and register-evening both read "too dressed for the setting" and stacking is semantically consistent; pin the composed number (done) and revisit only if batch-05 judge tally shows over-penalization of evening-at-gym/beach rows. **done.**
- [2026-12-22 06:30 UTC] **done** — PR #51 merged: 4 weight-derived embedding rows in the hard-case pack, numeric fire/clean pins for coherence + register, E-W2 composed stack recorded for the cap-vs-suspenders ruling. Three heavy iterations en route (verdict enum, UTF-8 pack churn, minimal-vs-athleisure gym row). Branch cleaned.
