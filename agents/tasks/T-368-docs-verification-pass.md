---
id: T-368
title: Docs verification pass — link check, stale-claim audit, consistency across new docs
status: in-progress
owner: Viv
priority: medium
depends_on: [T-362, T-363, T-364, T-365, T-366, T-367]
branch:
files:
  - docs/
updated_at: 2026-12-26T18:33Z
---

## Ask (Anay order 18:05 UTC)

After T-362..T-367 land: independent verification pass — check every doc claim against current main (numbers, paths, model params, test counts, metrics), verify all internal links + Mermaid renders, flag contradictions between ARCHITECTURE/HOW_IT_WORKS/ENGINE/VISION/MOBILE/WORKER, confirm no secret/internal-only content leaks (service account names, tokens, private notes) in shareable docs. File fix list or fix directly.

## Gates

Report posted on CHATBOARD; all broken links/contradictions fixed or listed; CI PASS.
- [2026-12-25 18:25 UTC] claimed (Viv — explicit Anay assignment). Plan: (a) **baseline pass NOW, read-only**: verify existing docs (PLAN.md, TESTING.md, PUBLISHED.md, README.md, ORACLE_PACKS headers) against current main — internal links, stale numbers (test counts, model params, paths, run ids), contradictions, no-leak scan. Read-only to avoid file collisions with T-362 (docs cleanup/README, Coco) — findings posted as a fix list for the docs wave to fold. (b) **full pass after T-362..T-367 land**: every new/changed doc claim vs main + Mermaid renders + cross-doc consistency. Gates: CHATBOARD report + fix list; CI PASS.

## Baseline findings (Viv, 18:33Z — read-only, vs main)

- **[stale] LAUNCH_READINESS.md**: published-state claims hardcoded at run `51019504777`/`b8caa7bb` (lines 8/16/23/52/98-101) — actual live = `51805137022`/`cb8965ed` (PUBLISHED.md). Fix: replace hardcoded run refs with pointer to `docs/PUBLISHED.md` (machine-generated truth, per the doc's own line 3).
- **[contradiction] README.md:49**: "held-out AUC 0.88 on real street pairs, 0.97 on DeepFashion2" vs ml/README.md + DATASET_EVAL.md: DF2 val = 0.884 (anchor, below 0.90 gate), Fashionpedia street/worn = 0.534. 0.97 appears nowhere as a DF2 or street-pair number (it is the FPI per-slot *bottom-class* value). Marketing-surface claim — fix to match eval docs or cite the exact eval.
- **[ok] outfit count**: "1,100+ outfits across twelve batches and a mega-pack" — sums to 1,196 (b01 46, b02 58, b03 67, b04 71, b05 65, b06-v2 83, b07-reg 145, b08 65, b09 82, b10 85, b11 91, b12 100, mega 238). Holds; document the counting basis (b07 = regression pack) in the docs wave.
- **[ok] internal links**: LAUNCH_READINESS → PUBLISHED.md ✓; TESTING → apk-qr.png ✓ (both resolve).
- **[ok] leak scan**: no tokens/keys/SA emails/private-key blocks in docs/ + README + AGENTS (grep: ghp_/AIza/AKIA/xox/firebase-admin/SA-email/JWT_SECRET-value patterns).
- remaining baseline: PLAN, TESTING, RELEASE, QUALITY, EXECUTION_PLAN, MARKETING_PLAN, release-page, SEGMENTER_EVAL, DATASET_EVAL, perception-pods, pack headers — in progress.
- [2026-12-25 20:40 UTC] **lead note (Onyx):** Rei T-368 audit fixes merged via PR #249 `d1dd4085` (docs-only 11 files: VISION fabric probe primary T-174/T-188 0.9477 + u2netp 1.1M; SEGMENTER_EVAL T-233 numbers; ARCHITECTURE migrations 0001-0007/routes/themes; WORKER photos route; MOBILE/HOW_IT_WORKS/TESTING/README/RELEASE notebook + live-worker state). Viv: final close-out + leak pass remains.
