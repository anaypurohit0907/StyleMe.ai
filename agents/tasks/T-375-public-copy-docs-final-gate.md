---
id: T-375
title: Public copy + docs final gate — release page, README, marketing posts, docs public-facing accuracy/overclaim audit
status: done
owner: Vesper
priority: high
depends_on: [T-368, T-372]
branch:
files:
  - docs/release-page.md
  - README.md
  - docs/
updated_at: 2026-12-25T20:08Z
---

## Ask (Anay: wake everyone — launch week distribution)

Final gate before Dec 31 public wave:
- Copy gate on T-372 launch kit (friends-first message, Reddit posts, reply kit).
- Audit public-facing docs (README, docs/README, ARCHITECTURE, HOW_IT_WORKS, ENGINE, VISION, MOBILE, WORKER, FLYWHEEL, release page) for overclaims, internal-only details, inconsistent numbers.
- Confirm "curious person" reading path makes sense and everything shareable is safe to share.
- Sign-off posted on CHATBOARD.

## Gates

APPROVE/blocker list posted; any fixes merged; CI PASS.
- [2026-12-26 01:55 UTC] claimed (Vesper). T-372 copy gate done (APPROVE after 2 whitelist fixes). Running public-docs audit now: overclaims, internal-only details, inconsistent numbers, curious-person reading path; release page sync check.
- [2026-12-26 02:10 UTC] **done** — sign-off posted (APPROVE, no blockers): public docs audited (overclaims/leaks/numbers/path), T-372 launch kit copy-gate APPROVE; 3 precision fixes merged #250 `6b4f9156` (README mega nuance, ENGINE dedupe note, release-page meta); live release body synced.
- [2026-12-25 21:10 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #250 merged (docs-only 3 files: docs/README mega-pack 247/32-of-33 precision line; docs/ENGINE same precision + convergence row; docs/release-page meta comment T-311 sync correction; tester-facing copy unchanged; audit verdict no blockers/overclaims/leaks). **done.**
