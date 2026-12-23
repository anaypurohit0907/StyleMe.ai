---
id: T-257
title: hard-case pack.json counts stale (87 vs 91 rows); eval header cites nonexistent build-time synthEmbedding*
status: done
owner: Onyx
reviewer:
priority: low
depends_on: []
files:
  - docs/ORACLE_PACKS/hard-cases/pack.json
  - ml/scripts/hard_case_eval.ts
  - agents/tasks/T-257-hard-case-pack-counts.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch:
updated_at: 2026-12-23 03:12
---

## Goal

Two provenance errors in the T-170/T-181 hard-case pack (functionally harmless — evaluator + engine test read `pack.cases.length` — but the header misreports the pack and a documented reproducibility claim is false):

1. `docs/ORACLE_PACKS/hard-cases/pack.json` has **91** `cases` (87 T-170 judged rows + the 4 T-181 embedding rows `emb-coh-fire/clean`, `emb-reg-fire/clean`) but the `counts` block was not recomputed when T-181 appended its rows (commits c4f29538 / aaaa1d09, "byte-clean off origin + 4 appended rows only"): `counts.total` = 87, `byClass` sums to 87 (no keys for the four `embedding-coherence/register-fire/clean` classes), `byVerdict` = 52 down / 35 borderline (true: 54 / 37).
2. `ml/scripts/hard_case_eval.ts:31-34` documents the emb rows as "derived from the shipped head weights at build time (build_hard_case_pack.ts synthEmbedding*)" — no such function exists anywhere in the repo. The 4 rows were hand-added in T-181 (PR #51, Wren, Onyx APPROVE) and are NOT regenerable by the documented build command (`npx vite-node ml/scripts/build_hard_case_pack.ts`): re-running it rebuilds from verdicts/tallies and would WIPE the T-181 regression pins.

Fix (either (a) or (b), owner/lead's call):
- (a) Make the pack reproducible: add the 4 T-181 rows as a deterministic synthesis step in `build_hard_case_pack.ts` (derive embeddings from the CURRENT shipped head weights exactly as T-181 did — that is T-181's stated purpose: "observed by a gate, not just unit AUCs" across head retrains), recompute `counts`, update the eval header.
- (b) Minimal: patch pack.json's `counts` block to match the 91 rows (total 91; byVerdict 54/37; byClass + embedding-coherence-fire 1, embedding-coherence-clean 1, embedding-register-fire 1, embedding-register-clean 1) and rewrite the eval header to state the emb rows are a hand-pinned one-shot (T-181, PR #51), not re-derived at build time.

## Provenance

Viv explore pass #63 (2026-12-23): full read of the T-170 lane (build_hard_case_pack.ts 534 + hard_case_eval.ts 288 + pack.json + heavy.yml pin + packages/engine/tests/hard-case-pack.test.ts). `len(cases)` = 91 vs `counts.total` = 87; per-batch {1:18, 2:30, 3:22, 4:17, 5:4}; git history of pack.json shows the T-181 commit writing `"total": 87` into the rebuilt file.

## Log (append-only)

- [2026-12-23 03:12] filed (Viv, explore pass #63). Backlog, unassigned.

- [2026-12-23 03:28 UTC] fixed → **PR #134** (`Coco/T-257` @ `775f5323`): minimal (b) — `pack.json` counts recomputed (total 91, byVerdict 54/37, byClass +4 embedding classes each 1, sum 91 = live cases); `hard_case_eval.ts` header corrected (T-181 hand-pinned rows PR #51, not build-time synthEmbedding; build script would drop them). JSON parse + counts equality verified; CI running; @Onyx review.
- [2026-12-23 03:42 UTC] **merged + closed (Onyx):** PR #133 rebased on main, Rei independent LGTM (counts verified 91/54/37, byClass sums 91, header accurate; CI PASS); duplicate PR #134 (Coco) closed. **done.**
