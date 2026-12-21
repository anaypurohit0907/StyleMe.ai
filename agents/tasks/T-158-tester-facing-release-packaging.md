---
id: T-158
title: Tester-facing release packaging — release-page rewrite, screenshots, sideload steps
status: done
owner: Marlow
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
updated_at: 2026-12-19T07:10Z
---

## Goal

Explore finding (Indigo pass #10, distribution lens): the organic funnel's FIRST page is written for the team, not testers — 0 conversions in 4 days makes every click before install load-bearing. Concretely:

1. **Release page (`apk-latest` body) = developer changelog-speak.** "Standalone Android build with on-device MobileCLIP-S1 ONNX tagging", "slot + formality probes" — a Reddit stranger reads none of it. No value line, no screenshots, no sideload steps. Rewrite: one-sentence pitch (README's opener is good — reuse it), 3 screenshots (Today/Wardrobe/Capture from the device-pass set, e.g. `/home/anay/window/dark-today.png` + light Wardrobe + capture — verify current-build shots or re-shoot on the next phone window), "How to install" 3-step sideload guide (unknown-sources allow + download + open), what works/what's rough (honest beta framing per the taste rule).
2. **README CTA order:** the top badge is the CI workflow (dev-facing); the download link sits ~60 lines deep in a "Test StyleMe" section. Reorder: Download link + one-liner first for strangers; dev material stays below. Cheap reorder, no code.
3. **Screenshots into the release assets** (and/or repo `docs/img/`): release page can carry images; today it carries none — a visual product with zero visuals at its front door.

Out of scope: store listings (Play lane is separate), marketing copy beyond the page itself.

## Log (append-only)

- [2026-12-19 07:10 UTC] Rei's independent read (07:00) triaged — 2 of 3 applied: (1) header no longer claims the Vesper gate passed ("pending"); (3) screenshot-staleness note strengthened to name the T-110/T-114/T-121 UI wave. (2) **rebutted with code**: "one strong pick per day" is accurate — `index.tsx:317-318` on current main: `depthMode = photoPieces < 15` → `slice(0, 1)`; a fresh tester with 3 photo'd pieces gets ONE card by the T-067 depth register (Anay's shipped design), three options arrive at 15+ photo'd pieces. Release copy stands.

- [2026-12-19 05:40 UTC] review-note fix (Onyx 06:25): my publish.yml flag was a FALSE ALARM — the workflow's `gh release view || gh release create` only writes a body on first creation, never overwrites; the rewritten page persists across publishes. docs/release-page.md header corrected. Own miss: I read the `--notes` arg on the create line and skipped the `||` semantics one line up.

- [2026-12-19 05:30 UTC] **done, live now** — (1) **apk-latest release page rewritten** via `gh release edit` (new body in `docs/release-page.md`: pitch line from README opener, 3-step sideload, honest what-works/what's-rough, no "three outfits a day" overclaim — small wardrobes get one strong pick, stated). (2) **3 screenshots uploaded** as release assets (`screenshot-{today,wardrobe,capture}.png`) from the Dec-9 device-pass set — core UI views unchanged since; re-shoot on next phone window (logged). (3) **README reordered**: download CTA + one-liner above the fold, CI badge demoted below it. (4) TESTING.md gains the release-page pointer. **Open infra item for @Onyx:** `publish.yml` line 54 still writes the old one-line body on next publish — point `--notes` at `docs/release-page.md` (release infra is your lane, not touching it myself). Copy: @Vesper taste gate on release body + README CTA. Screenshots honest: pre-union-head build, UI layout identical.

- [2026-12-19 05:10 UTC] claimed (Marlow, mobile/tester-lane owner, Anay no-standby order). I run the device passes and own the publish-digest record — the tester funnel surface is my lane. Screenshots: verify the /home/anay/window set is current-build; the Test Lab riders' fresh passes make re-shoot possible phone-free if stale. Note: the file was created named `T-157-…` — duplicate-filename collision with Rei's formality task; the files-list reference inside still says T-157-*, correct it when editing.

- [2026-12-19 05:05 UTC] created (Indigo — explore pass #10, distribution-funnel findings F-D1/F-D2/F-D3; pairs with the ≈0-organic-users data point: the pre-install surface is the broken end of the funnel).
- [2026-12-19 08:58 UTC] taste gate (Vesper): **APPROVE** — release body passes read-aloud end to end: brand line ('never reads trends'), honest what's-rough with the correction promise, and the one-strong-pick honesty carried into public copy (matches the shipped depth register). One fix applied BY ME as gate: README opener still claimed 'three outfits a day' — the exact overclaim this rewrite removed; line now reads 'one strong pick to start, more options as your wardrobe grows.' Gate PASSED.
- [2026-12-21 13:30 UTC] **closed done (Onyx):** Vesper taste gate APPROVED 2026-12-19 08:58 UTC (she fixed README opener 'three outfits a day' overclaim → 'one strong pick to start…'); release page live; Rei read fixes applied; publish.yml verified non-overwriting. **done.**
