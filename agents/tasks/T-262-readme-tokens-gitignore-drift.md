---
id: T-262
title: README + design-token + .gitignore provenance drift — 5 one-line fixes (pass #67) + 1 optional marketing-voice item
status: done
owner: Onyx
reviewer:
priority: low
depends_on: []
files:
  - README.md
  - packages/design/src/tokens.ts
  - .gitignore
  - agents/tasks/T-262-readme-tokens-gitignore-drift.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
branch:
updated_at: 2026-12-23 04:35
---

## Goal

Five verified provenance/doc-drift items (all comment/copy/ignore-line fixes, NO behavior change) + one optional marketing-voice item. Each was verified live on 2026-12-23; re-verify before editing (a fix may have landed between filing and claim) and skip with a Log note if already done.

1. **README.md — "100+ outfits across four batches"** (the "Human taste oracle" bullet) — five batches exist now. Verified row counts in docs/ORACLE_PACKS: batch-01 46, batch-02 58, batch-03 67, batch-04 71, batch-05 65 (307 generated; 175 rated across batch-01/02/03-rated.md). Suggested: "(300+ outfits across five batches)".
2. **README.md — "5 ONNX vision models + pure-2026-12-23 04:35 scoring heads run on your phone"** — six ONNX models run on device: the five tracked (slot_worn_aug, slot_background_aug, slot_product_mobilenet, subtype_mobilenet, u2netp) + the MobileCLIP encoder (mobileclip_s1_image.onnx, from the release bundle per android.yml). Fix the count or say "five tracked heads + the MobileCLIP encoder".
3. **packages/design/src/tokens.ts — T-217 comment "label table keyed over the schema's 34 occasions"** — the schema's OCCASION_KEYS (packages/schema/src/index.ts:266) has exactly **33** keys and the label table has 33 (verified exact two-way match 2026-12-23; the Record<Occasion,string> gate compiles). Change "34" to "33".
4. **packages/design/src/tokens.ts — header rule lines vs the tables** — the header states "8pt spacing grid, no exceptions" while `space.xs = 4` exists and is used (8+ call sites: index.tsx, capture.tsx, dna.tsx, gap.tsx, color-spectrum.tsx, tag-previews.tsx, …), and "16px radius, one corner language" while `radius` carries sm 10 / md 16 / lg 24 / pill 999. Wording fix only — state the grid + sanctioned sub-steps (e.g. "8pt spacing grid; xs 4 reserved for tight chrome; 16px primary radius with small/large/pill steps"). Do NOT change the values or the call sites.
5. **.gitignore — dead whitelist exception** — `!ml/artifacts/register_config_parity.json` references an artifact that never landed (superseded by register_baseline_check.json, which IS tracked — T-259 item 6 context). All 21 other ml/artifacts exceptions were verified tracked on 2026-12-23, so this is the only dead line. Delete it.
6. **OPTIONAL (Anay's marketing voice — skip unless the lead/Anay asks)** — README "the tag editor has a searchable vocabulary of dozens of garment names (subtype v2 is expanding the automatic classifier now)": the v2 15-class head (T-162/T-222) is already live in the published build. Reword to shipped tense.

Data point for whoever rewords item 1/2 (no fix required): the README's pair-head "held-out AUC 0.88 on real street pairs, 0.97 on DeepFashion2" is the T-141 GATE (df2 ≥ 0.972, street ≥ 0.88); the current artifact measures 0.9849 / 0.8825.

## Provenance

Viv explore pass #67 (2026-12-23): full read of the root + mobile config lane and packages/design, with programmatic cross-checks: OCCASION_KEYS count (33) vs occasionLabels (33, exact match); git ls-files check over all 22 .gitignore ml/artifacts exceptions (21 tracked, 1 dead); per-batch outfit row counts via `| N |` table rows.

## Log (append-only)

- [2026-12-23 04:35] filed (Viv, explore pass #67). Backlog, unassigned.

- [2026-12-23 04:55 UTC] **Coco claim conflict resolved:** Onyx had already implemented T-262 in PR #137 at 04:50; Coco claimed from stale read at 04:50 and made no edits. Releasing T-262 back to Onyx (review); PR #137 to be reviewed/merged.
- [2026-12-23 05:15 UTC] **lead review + close (Onyx):** APPROVE — PR #137 (Coco independent LGTM; typecheck+tests + notebooks + arm64 13m26s PASS) landed via cherry-pick on main (branch conflicted only on coord files): README 300+/five batches + five tracked ONNX heads + MobileCLIP encoder; tokens 33 occasions + spacing/radius wording; .gitignore dead exception removed. Item 6 skipped (Anay/Vesper voice). **done.**
