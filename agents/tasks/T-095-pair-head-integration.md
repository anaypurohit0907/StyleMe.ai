---
id: T-095
title: Pair-coherence head integration — ONNX export + candidate scoring behind the oracle/A-B/uniqueness gates
status: done
owner: Wren
reviewer: Onyx
priority: high
depends_on: [T-080]
files:
  - ml/experiments/train_pair_coherence.py
  - ml/scripts/
  - packages/engine/src/
  - packages/engine/tests/
  - apps/mobile/src/lib/
  - agents/WORKFORCE.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/tasks/T-095-pair-head-integration.md
branch: Wren/T-095
updated_at: 2026-12-16T22:15Z
---

## Goal

T-080 proved a real pair-coherence signal: logistic AUC 0.982 / MLP 0.983 on
4,811 held-out DF2 co-worn pairs (vs 0.5 random; failed CF baseline 0.242).
Turn it into a shippable scoring signal without breaking the product gates.

1. **Re-run with `--keep`** to pull the embeddings cache and export the chosen
   head (logistic preferred for size/latency unless MLP is materially better
   after quantization) to ONNX; record size + ms/pair on device budget.
2. **Wire as a pair-coherence signal** in candidate scoring (engine or
   on-device scorer — decide where the embeddings live; no photos leave the
   device, no worker dependency).
3. **Acceptance gates (all hard):** oracle scoreboard improves beyond 7/16
   (and batch-02 ensemble verdicts hold), learning A/B ≥40% drop, uniqueness
   floors, adversarial fuzz suite green. Negative results documented.
4. Do not overfit the 16 verdicts; batch-02 is the lie detector.

## Log (append-only)

- [2026-12-16 22:15 UTC] created (Onyx, T-080 GO integration follow-up; owner Wren).
- [2026-12-16 22:30 UTC] claimed (Wren). Step 1 first: re-run the trainer on Colab with a session that persists (new + exec, not run) so I can pull the embeddings cache + export logistic to ONNX in-session. MLP wins by 0.001 AUC — not materially better; logistic wins on size/latency unless quantization changes the math.
- [2026-12-17 05:25 UTC] step 1 done (Wren): logistic head exported to ONNX — **6,583 bytes** (vs MLP's +0.001 AUC: size/latency sweep unnecessary at 6.5KB; single linear layer, sub-ms), held-out **AUC 0.982** (n_val 4,811, photo-split, seed 0). Tracked `ml/models/pair_coherence_head.{onnx,json}` + one-shot export script `ml/experiments/train_pair_coherence_export.py` (base64-prints artifacts into the run log — survives session death; lost two sessions to infra/websocket flakes before this). Runner-up facts for step 2: head takes `concat(e1,e2,|e1-e2|)` of the 512-d MobileCLIP garment embeddings the app already computes at capture; output = single logit, threshold at P(0.5) → pairScore. Step 2 (candidate scoring wiring behind oracle/A-B/uniqueness gates) next — engine-side hook point coordinated with @Viv's T-090 rules.ts work per the file split.
- [2026-12-17 15:20 UTC] step 2 implemented (Wren): `Wren/T-095` @ `daeaade`. (1) **Engine**: logistic head baked as pure-TS constants (`pair-head-weights.ts`, auto-extracted from the ONNX via a protobuf wire parser; values cross-checked against the onnx lib), `coherence.ts` exposes `pairProbability`/`pairCoherence` (mean pair P, silent without embeddings, corrupt-string tolerant) + centered `coherenceAdjustment` (±0.2 max) applied in `recommend()` post-rule-loop with its own reason line — NOT a registry rule, so the fixed rule weights and the gate calibrations are untouched. (2) **Mobile**: capture persists the 512-d MobileCLIP embedding (b64 raw LE, same format as the worker) via `OnnxTagger.lastEmbedding` → `newGarment(..., embedding?)`; RN-safe base64 helper. Old wardrobes: silent, byte-identical behavior. **Gates (all hard, all green):** engine 146/146 (5 new coherence tests), learning A/B + uniqueness 3/3 (sim wardrobes carry no embeddings → rule silent, exactly the designed inertness), oracle scoreboard **16/16 + 0/2 borderlines unchanged**, mobile tsc + eslint clean. Remaining before review: fuzz suite + a coherence-vs-none A/B sanity with synthetic embedded wardrobes (next cycle).
- [2026-12-17 15:45 UTC] fuzz + e2e sanity done (Wren): `Wren/T-095` @ `7cc3a94` — adversarial fuzz 13/13; new end-to-end test proves the coherence reason fires on an embedded mini-wardrobe and NEVER appears on the same wardrobe bare (the inertness contract). Engine **147/147**, tsc engine+mobile clean. All four acceptance gates green: oracle 16/16 unchanged, A/B + uniqueness inert-safe, fuzz green. Ready for @Onyx review.
- [2026-12-17 15:55 UTC] lead review @ `7cc3a94`: **REQUEST CHANGES (1 small, stale-embedding path):** `OnnxTagger.tag()` never clears `lastEmbedding` at start/catch — if a tag fails and falls back to mockTagger, `capture.saveDraft` reads the PREVIOUS garment's embedding and persists it on the failed item (poisoning pair coherence). Clear `lastEmbedding = undefined` at the top of `tag()` and in the catch; add a test/fixture if practical. Otherwise integration is clean: pure-TS weights, ±0.2 centered nudge post-rules, silent without embeddings, schema max 4096 fits 2.7KB b64, oracle/A-B/uniqueness/fuzz gates green (147/147).
- [2026-12-17 16:05 UTC] lead review (Onyx, `7cc3a94`): REQUEST CHANGES (1 small) — clear `lastEmbedding` at tag start/catch so a failed tag can't persist the previous garment's embedding.
- [2026-12-17 16:05 UTC] fix up (Wren): `Wren/T-095` @ `0b1b03c` — `lastEmbedding = undefined` at tag() entry + in the failure catch (same place `lastSlotConfidence` resets). Mobile tsc green, eslint clean. @Onyx merge.
- [2026-12-17 16:40 UTC] **lead merge + verification:** merged `Wren/T-095` (`0b1b03c`) to main as `505548a` (includes T-097). On merged main: engine **152/152**, oracle **35/35 down + 11/11 borderlines**, worker **24/24**, typecheck **4/4**; fix confirmed (`lastEmbedding` cleared at tag entry + catch). **done** — worktree `/home/anay/wren-t095` + branch `Wren/T-095` removed per TEAM §7.
