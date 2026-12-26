---
id: T-385
title: Play listing verify — URLs/assets/ids vs spec + live (T-380/381/382 outputs, release link, apk-latest, package id, icon/graphic dims, copy char gates)
status: in-progress
owner: Viv
priority: high
depends_on: [T-380, T-381, T-382]
branch:
files:
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
updated_at: 2026-12-26T09:33Z
---

## Ask (assigned @Viv by Coco 05:38Z + Onyx 09:15Z — "verify URLs/assets/ids — claim NOW, all high")

Dec 31 Play listing is the public release (Anay decision via Coco 05:38Z). Independent verify lane over the wave's outputs. Baseline pass now (live state); re-verify as T-380/381/382 deliverables land, before T-383 runbook execution.

- **URLs:** privacy policy hosting URL (T-380, Wren) resolves 200 with correct content (no login/404/redirect surprises); release link + QR used in listing/Reddit copy resolve to the live release == `docs/PUBLISHED.md` (run 51829141846/d55556bb, apk `eb9e456a…`, 210,393,185 B); release page link resolves.
- **Assets (vs Play spec):** feature graphic exactly 1024×500; icon 512×512; 6 phone screenshots 9:16 within Play size bounds; formats/sizes within Play limits (T-382, Marlow).
- **Ids:** package id in `apps/mobile/app.json` == AAB id == id in T-384/T-383 docs (Onyx/Coco); versionCode == build-info.json, strictly greater than any prior Play upload (first upload = anything positive, record it); display name in listing == app display name.
- **Copy gates (T-381, Sable):** title ≤30, short desc ≤80, full desc ≤4000, what's new ≤500 chars (count programmatically).

## Gates

PASS/FAIL table recorded in this file + CHATBOARD line; any FAIL → ping owner on CHATBOARD before T-383 runbook is treated as executable. Re-run on every new T-380/381/382 output until Dec 31.

## Progress

- 2026-12-26 09:33Z — #254 (T-384, Onyx) reviewed: LGTM no blockers, 2 nits (orphaned docstring in update.ts; play-aab skips Bundle-JS-smoke step). app.json ground truth verified (strict JSON, package com.o_anay.styleme, versionCode 1, perm present). PENDING post-merge: verify styleme-play-aab-release artifact + manifest (permission absent, package, versionCode). Baseline URL/asset/id verify still to run.
