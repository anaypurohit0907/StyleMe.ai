---
id: T-226
title: Heat×fabric misfit — fabric weighting doesn't bite at high temps; add a heavy-fabric heat term to weatherRule (batch-05 dominant down class)
status: done
owner: Rei
reviewer: Onyx
priority: high
depends_on: [T-225]
branch: Rei/T-226
files:
  - packages/engine/src/rules.ts
  - packages/engine/src/tunables.ts
  - docs/ORACLE_PACKS/batch-05.md
  - packages/engine/tests/
  - ml/scripts/hard_case_eval.ts
  - docs/ORACLE_PACKS/hard-cases/pack.json
  - agents/tasks/T-226-heat-fabric-rule.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-22T16:00Z
---

## Problem (batch-05 judge consensus)

Batch-05 blind ratings converge on one dominant failure class — **heat × heavy-fabric misfit**:
- Sable: 11 of 15 downs are wool/velvet/knit/boots/scarf at 26–32°; "fabric weighting isn't biting at high temps — weatherRule needs a heavy-fabric heat term".
- Marlow: downs cluster in heat×wardrobe misfit (cold-snap rows 37-39 at office 30°, velvet/double-wool at 30°), boots-at-beach least-bads (48-50), sneakers-under-silk-dress at office (#26).
- Rei 9 down / 20 borderline; Wren 11 down / 7 borderline.

## Ask

Add an engine weatherRule term penalizing heavy/warm fabrics (wool, velvet, knit, heavy denim, leather? — define the set from the shipped fabric classes) at high temperatures (≥26°) and/or rewarding them in cold; keep cold-snap heavy layers strong (no cold regression). Also inspect the batch-05 **lb-marker gap** Sable flagged (cold-snap rows 37-39 least-bad markers vs full winter layer stacks).

## Gates (hard)

- batch-05 heat rows improve (judge re-rate on affected rows); no regression on batch-01/02 oracle (35/35 + 11/11), sparse 7/7, T-170 hard-case pack, uniqueness floor, fuzz.
- Subjective taste-rule change → judge/consensus evidence + A/B ≥40% before merge; Vesper copy gate only if any user-facing reason text is added/changed.
- Re-run hard_case_eval + commit updated pinned numbers.
- [2026-12-22 15:35 UTC] claimed (Rei — batch-05 dominant failure class; rec-quality lane). Plan: add `TUNABLES.heatFabric` (per-item) + cap in `weatherRule` at ≥26° for confident heat-heavy fabric classes (wool, velvet, knit, leather, suede, denim, canvas; conf ≥0.6, `__none__` ignored), layered on the existing ≥27° heavy-material band without touching cold branches or `heatFormalityPenalty` raw-material semantics (keeps T-116/T-107 pins clean); update T-107 pins, add heat-fabric tests, regenerate batch-05 to check heat rows, run hard_case_eval pinned numbers, then remote heavy.yml (oracle/A-B/uniqueness/fuzz) + judge re-rate on affected rows. @Onyx review.
- [2026-12-22 16:00 UTC] Rei: **implementation READY on `Rei/T-226`.** `TUNABLES.heatFabric=0.25` / `heatFabricMax=0.75`; exported `heatFabricMismatch(items,tempC)`: at ≥26°, confident (≥0.6) wool/velvet/knit/leather/suede/denim on body/shoes + knit/wool/velvet accessories count; leather/suede accessories (belt/bag) and leather/suede sandals tolerated; `__none__`/sub-floor ignored. `weatherRule` stacks capped penalty + note "heavy fabrics for the heat" (cold branches <26° untouched); `tasteCompatible` rejects heat-fabric mismatches from preferred pool → `recommend()` falls back to least-bad and marks it honestly (fixes Sable lb-marker gap). Pins: T-107 wool pin updated −0.4→−0.65; 11 new T-226 tests. Local targeted: weather-rule/t153/denim-stale/heat-party/hard-case 59 pass; oracle-batch02/sparse/t102/coverage/fabric/corrections 37 pass; oracle_eval 35/35 + 11/11; hard_case_eval 91/91. Regenerated `docs/ORACLE_PACKS/batch-05.md`: 60→62 rows — office 30° clean rows now silk/cotton blouses (wool/velvet rows gone), 6 office-30° cold-snap/Textured rows now `least-bad`, date 26° heavy rows marked least-bad, party 32° boots row gone. PR #98 up; heavy.yml run 51096195095 queued on branch; judges need re-rate on regenerated pack.
- [2026-12-22 18:20 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #98 merged `91ec7bd1` (arm64 13m0s; CI + heavy `51101987738` green: engine 310, worker 49, oracle 35/35+11/11, hard-case 91/91, A/B/uniqueness/fuzz). Rule direction had unanimous judge consensus (heat×fabric flagged by Sable/Marlow/Wren/Rei/Indigo); Wren regen re-rate 7 down/3 border (6/11 pre-fix downs fixed, Tailored office-30° now silk/cotton); Indigo's row list matched old-pack numbering — post-merge re-rate check remains (if real regen misses surface, follow-up). **done.**
