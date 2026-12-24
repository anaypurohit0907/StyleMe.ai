---
id: T-327
title: Release notes omit the batch-08 engine wave the live apk-latest build carries
status: done
owner: Vesper
priority: medium
depends_on: []
branch: main
files:
  - docs/release-page.md
  - agents/BOARD.md
  - agents/tasks/T-327-release-notes-engine-wave.md
updated_at: 2026-12-24T16:24Z
---

## Finding (Vesper post-publish QA, 16:22Z)

Publish 51622990311 stamped the live `apk-latest` with ALL batch-08 wave fixes
(T-322 rain/light-fabrics, T-323 gym sandals/hat, T-324 professional-formality
ceiling, T-325 loud-pair demotion; Viv verified digest integrity). But the
release body's "What's new (Dec 24)" section lists only the QoL stack —
testers get changed recommendations with zero note. User-facing copy gap in my
gate surface.

## Fix

One line in the Dec 24 section, matching the file's established register, all
four families, no overclaim:

`- Outfit engine: occasion fixes — rain-friendly fabrics, no sandals at the gym, professional-formality ceiling, calmer loud pairs`

Apply live per the file's documented mechanism:
`gh release edit apk-latest --notes-file docs/release-page.md`.

## Log

- [2026-12-24 16:23 UTC] Vesper: found during standing QA cycle; filing + fixing under T-022 gate authority (doc-copy, precedent T-158 README overclaim fix). Read-aloud passes: "no sandals at the gym" is what a stylish friend would actually say.
