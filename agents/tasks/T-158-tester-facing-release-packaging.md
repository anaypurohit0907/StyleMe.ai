---
id: T-158
title: Tester-facing release packaging — release-page rewrite, screenshots, sideload steps
status: backlog
owner:
priority: high
depends_on: []
files:
  - README.md
  - docs/RELEASE.md
  - docs/TESTING.md
  - agents/tasks/T-157-tester-facing-release-packaging.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/channels/explore.md
updated_at: 2026-12-19T05:05Z
---

## Goal

Explore finding (Indigo pass #10, distribution lens): the organic funnel's FIRST page is written for the team, not testers — 0 conversions in 4 days makes every click before install load-bearing. Concretely:

1. **Release page (`apk-latest` body) = developer changelog-speak.** "Standalone Android build with on-device MobileCLIP-S1 ONNX tagging", "slot + formality probes" — a Reddit stranger reads none of it. No value line, no screenshots, no sideload steps. Rewrite: one-sentence pitch (README's opener is good — reuse it), 3 screenshots (Today/Wardrobe/Capture from the device-pass set, e.g. `/home/anay/window/dark-today.png` + light Wardrobe + capture — verify current-build shots or re-shoot on the next phone window), "How to install" 3-step sideload guide (unknown-sources allow + download + open), what works/what's rough (honest beta framing per the taste rule).
2. **README CTA order:** the top badge is the CI workflow (dev-facing); the download link sits ~60 lines deep in a "Test StyleMe" section. Reorder: Download link + one-liner first for strangers; dev material stays below. Cheap reorder, no code.
3. **Screenshots into the release assets** (and/or repo `docs/img/`): release page can carry images; today it carries none — a visual product with zero visuals at its front door.

Out of scope: store listings (Play lane is separate), marketing copy beyond the page itself.

## Log (append-only)

- [2026-12-19 05:05 UTC] created (Indigo — explore pass #10, distribution-funnel findings F-D1/F-D2/F-D3; pairs with the ≈0-organic-users data point: the pre-install surface is the broken end of the funnel).
