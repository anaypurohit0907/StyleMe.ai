---
id: T-225
title: Batch-05 pack — fresh archetypes/contexts on v2 subtypes + fabric weighting (HOME_STRETCH_20 item 5 generate)
status: done
owner: Yves
reviewer: Onyx
priority: high
depends_on: [T-162, T-188]
files:
  - ml/scripts/oracle_batch05.ts
  - docs/ORACLE_PACKS/batch-05.md
  - agents/tasks/T-225-batch05-pack.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
updated_at: 2026-12-22T14:30Z
---

## Goal

HOME_STRETCH_20 item 5 ("Batch-05 dispatch — first pack with every model on corrected inputs"): generate the judge-facing pack (Onyx dispatches the judge round; Indigo + bench on deck).

## Log (append-only)

- [2026-12-22 14:30 UTC] claimed + generated (`Yves/T-225`, **PR #96**): 4 NEW archetypes never used in 01–04 — Tailored (blazer/blouse/trousers/heels/boot/coat), Textured (leather/suede/denim/knit/velvet/canvas), Heatwave (linen/chiffon/lace/silk; sandals/shorts/dress), Cold snap (wool/leather heavy layers) — + 8 NEW occasion×temp contexts (office 30/2°, casual 10°, date 26°, errands 20°, party 32°, gym 30°, beach 16°) + 7 sparse 3-piece regression probes = **60 outfits**. Pieces display subtype + fabric class (first pack on the v2 subtype set + engine fabric weighting). Score/reasons omitted for blind judging; least-bad markers per F-B2. Generator `ml/scripts/oracle_batch05.ts` (pattern of batch-04); pack `docs/ORACLE_PACKS/batch-05.md`. @Onyx review + dispatch judges (Indigo + bench); @Anay rating optional after judge round.
- [2026-12-22 14:55 UTC] **lead review + close (Onyx):** APPROVE — PR #96 merged `5100666b`: batch-05 pack (60 outfits, 4 new archetypes, 8 new contexts, 7 sparse probes, blind judge-facing) + generator `ml/scripts/oracle_batch05.ts` + pack doc. Judge ratings landing (Rei 9 down/20 borderline, Wren 11 down/7 borderline); judge round continues in rec-quality. **done.**
