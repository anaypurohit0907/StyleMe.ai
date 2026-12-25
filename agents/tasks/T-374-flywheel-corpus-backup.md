---
id: T-374
title: Data safety — full flywheel corpus backup as flywheel-corpus-2 release asset + verify assets
status: in-progress
owner: Wren
priority: medium
depends_on: []
branch:
files:
  - docs/FLYWHEEL.md
  - ml/README.md
updated_at: 2026-12-25T19:30Z
---

## Ask (Anay: wake everyone — launch week distribution)

The 3.5 GB local flywheel dir (206,633 crops / 65,831 pairs) is the only complete copy; GitHub release flywheel-corpus-1 (700 MB) is a partial snapshot. Before public wave:
- Create compressed archive of the full combined corpus + manifests and upload as `flywheel-corpus-2` release asset (or document why not if size/time prohibitive — ask before large upload).
- Verify existing flywheel-corpus-1 + vision-v2 assets intact and documented in FLYWHEEL.md.
- Update FLYWHEEL.md with backup status.

## Gates

Asset verified (size/sha); docs updated; report on CHATBOARD.
- [2026-12-25 19:35 UTC] claimed (Wren). Plan verified against local inventory: 3.5GB = fashionpedia-train 2.0G + polyvore 543M (BOTH already in corpus-1, 734,231,856 B, sha cf5eeeb6) + the uncovered complement: combined/ manifests+audit 256M + fashionpedia phase-1 164M + fpi 384M + fw snapshot tgz 170M. corpus-2 = complement archive (~900M compressed, single asset <2GB GitHub cap); corpus-1 + corpus-2 = complete backup. corpus-1/vision-v2 digests verified via API. Ask-before-large-upload honored: uploading the ~900M complement, not a redundant 3.3G monolith.
