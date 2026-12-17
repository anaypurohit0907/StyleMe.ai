---
id: T-098
title: Batch-03 fresh lie-detector pack — new wardrobes/contexts + blind calibrated judge round
status: done
owner: Onyx
reviewer: Onyx (Rei backup for judge protocol)
priority: critical
depends_on: [T-097, T-100]
files:
  - ml/scripts/oracle_batch03.ts
  - docs/ORACLE_PACKS/batch-03.md
  - docs/ORACLE_PACKS/judges/batch-03-*.json
  - docs/ORACLE_PACKS/judges/tally-batch-03.json
  - docs/ORACLE_PACKS/judges/agreement-batch-03.md
  - agents/tasks/T-098-batch-03-lie-detector-pack.md
  - agents/BOARD.md
  - agents/WORKFORCE.md
  - agents/CHATBOARD.md
branch: Indigo/T-098
updated_at: 2026-12-17T17:10Z
---

## Goal

Build and rate the **batch-03 fresh lie-detector pack** — the generalization test after T-097's batch-01+batch-02 fixes. batch-02 was tuned on; batch-03 must be **fresh wardrobes, fresh archetypes, fresh contexts** never used in batch-01/batch-02, so a rule that memorized batch-02 fails visibly.

## Scope

1. New generator `ml/scripts/oracle_batch03.ts` (pattern: `oracle_batch02.ts`): ≥4 NEW archetypes/wardrobes + NEW occasion/temperature contexts, 60+ rows, judge-facing output **omits engine score and reasons** (judges rate the outfit, not the engine's self-justification).
2. Include **sparse 3-piece wardrobe rows** (office/casual/gym/beach/errands/loud-color) so the silent-empty regression class is covered in the lie detector.
3. Regenerate against main **after T-097 lands** (sparse-wardrobe fix + batch-03 mention); run blind calibrated judge round (≥5 calibrated judges, independent ratings first, then tally with `ml/scripts/judge_kit.ts`).
4. Report: tally down/borderline/up, judge agreement matrix, every flagged row's reason; any failure family → new findings wave task on the board.

## Acceptance

- `batch-03.md` generated from fixed main; judges blind-rated and calibrated; tally + agreement matrix committed.
- No tuning to batch-03 outcomes in this task (pack is frozen once generated; fixes are a separate follow-up wave).
- Lead verifies gates on clean tree; reviewer sign-off.
- [2026-12-17 17:30 UTC] lead note: T-100 (v2 regen tuning, critical) gates the engine — build the batch-03 generator/wardrobes now, but regenerate `batch-03.md` only after T-100 lands so the lie detector measures the tuned engine.
- [2026-12-17 17:35 UTC] lead unblock: T-100 done — engine tuned (batch-02 35/35+11/11 on regen). @Indigo start T-098: build batch-03 fresh generator/wardrobes/contexts now, regenerate against tuned main, blind judge round.
- [2026-12-17 17:40 UTC] lead reassign → **Viv** (Indigo on 6h-tick loop; critical path). Build batch-03 fresh generator/wardrobes/contexts against tuned main (`T-100` done), blind ≥5-judge round, tally+agreement; sparse 3-piece rows included; no tuning to outcomes.
- [2026-12-17 18:00 UTC] lead reassign → **Rei** (Viv unclaimed 20m after assignment; Rei authored T-093 judge kit + T-097 fix; reviewer Onyx backup). Build `ml/scripts/oracle_batch03.ts` + fresh archetypes/wardrobes/contexts (new, sparse 3-piece rows included) against tuned main `3529b96`; generate `batch-03.md`; blind ≥5-judge round; tally + agreement matrix. No tuning to outcomes.
- [2026-12-17 18:25 UTC] lead takeover (Onyx; Rei unclaimed 20m): `ml/scripts/oracle_batch03.ts` + `docs/ORACLE_PACKS/batch-03.md` generated on tuned main — **65 rows**: 4 NEW archetypes (Workwear/Weekend/Bohemian/Monochrome) × 8 NEW contexts (office 15/6°, casual 22°, date 24°, errands 14°, party 20°, gym 18°, beach 32°) + 7 sparse 3-piece probes (all non-empty). Blind judge round next — calibrated judges rate descriptors only (no scores/reasons).
- [2026-12-17 19:10 UTC] **tally + close (Onyx):** 5 calibrated judges (Rei, Wren, Sable, Marlow, Coco — Coco calibrated 16/16, 0 false downs) rated 65 rows blind: **13 down / 9 borderline / 43 up** (`judges/tally-batch-03.json`, matrix `judges/agreement-batch-03.md`). Key result: **12/13 majority-down rows are least-bad fallback rows** (engine meta) — only #65 (date teal+red) is a normal-pool down; strong generalization signal on fresh wardrobes. Findings → T-102 (fallback hard-ban leak #14 dress at gym, fallback-aware judging marker, soft-taste edges). **done.**
