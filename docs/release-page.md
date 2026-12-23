# StyleMe — apk-latest release page body (T-158 / T-263)

Tester-facing copy for the `apk-latest` GitHub release. **Lead decision 2026-12-23 (T-263 item 6): the live compact changelog body is the canonical shape** — this file mirrors it. Apply with `gh release edit apk-latest --notes-file docs/release-page.md`; publish.yml does NOT rewrite the body on publish (`gh release view || gh release create` only creates when absent), so the `**Build**` line is updated live on each publish (verified run + sha256 prefix; see `docs/PUBLISHED.md` for the machine-generated truth). Screenshots live as release assets, not body embeds. Copy: Vesper taste gate APPROVED (2026-12-19); compact changelog copy updated Dec 22.

---

Photograph your clothes once. Get the perfect outfit every morning.

**Install**: download `app-release.apk` → allow install from unknown sources → install. No account needed. Photos never leave your phone.

**What's new** (Dec 22):
- Camera captures work consecutively (no more relaunch-per-photo)
- Confirm every tag before saving — searchable garment types, full color spectrum, 20+ occasions
- Pairs-well-with suggestions on every item
- Style register (streetwear / office / evening / heritage / athleisure / minimal / romantic)
- Learned pair coherence (98% accuracy on do-these-go-together)
- Crash reporting (Sentry — 0 crashes on all testers)
- Backup and restore your wardrobe
- Narration layer (the app explains what it does in plain English)
- Dark mode, motion, haptics

**Build**: verified run 51221947033 · sha256 3b75911a…
