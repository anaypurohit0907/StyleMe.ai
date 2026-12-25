<!--
# StyleMe — apk-latest release page body (T-158 / T-263 / T-293)

Tester-facing copy for the `apk-latest` GitHub release. **Lead decision 2026-12-23 (T-263 item 6): the live compact changelog body is the canonical shape** — this file mirrors it. Apply with `gh release edit apk-latest --notes-file docs/release-page.md`; publish.yml does NOT rewrite the body on publish (`gh release view || gh release create` only creates when absent), so the `**Build**` line is updated live on each publish (verified run + sha256 prefix; see `docs/PUBLISHED.md` for the machine-generated truth). Screenshots live as release assets, not body embeds — refreshed per T-293. Copy: Vesper taste gate APPROVED (2026-12-19; new strings gated individually); body updated Dec 24 for the critical-fix build; engine-wave line gated by Vesper 2026-12-24 16:25Z (T-327).
-->

Photograph your clothes once. Get the perfect outfit every morning.

**Install**: download `app-release.apk` → allow install from unknown sources → install. No account needed. Photos never leave your phone.

**What's new** (Dec 25):
- Smarter outfit picks: no poolside wool coats, no sandals in the rain, no outdoor coats for staying in
- Better season matching and fewer loud color clashes

**What's new** (Dec 24):
- Nightowl theme — deep warm dark with amber-gold accent (Anay's pick)
- Theme picker: Catppuccin Mocha, Gruvbox, Tokyo Night, Nord + light/dark/rust
- Pick from gallery — single or multi-select from your phone's photos
- Undo a mistaken "Wear this" from the toast (12-second window)
- In-app update check — a banner tells you when a new build is out
- Crop-border erase: manually clean up cutout edges on busy backgrounds
- Camera permission recovers after Open Settings; shutter/gallery race guards
- Wardrobe: windowed grid (smooth at 200 items), search, nicknames, no overlap
- Today: shuffle/occasion race fixed; toast visible on dark themes
- Confirm dialogs + review actions one-shot guarded (no double deletes/saves)
- Outfit engine: occasion fixes — rain-friendly fabrics, no sandals at the gym, professional-formality ceiling, calmer loud pairs

**What's new** (Dec 22–23):
- Gallery picker (same pipeline as camera captures)
- Consecutive camera captures without relaunch (fix for the "capture dies" bug)
- Full tag editors on every capture — confirm before saving, edit anything inline
- Style register: smarter outfit matching by style family
- Pair coherence: outfits that go together, not just individually good pieces
- Backup/restore to a file; Sentry crash reporting; dark mode; motion; haptics
- Fabric, pattern, fit, season, material — every tag editable, every piece

**Build**: verified run 51805137022 · sha256 (see docs/PUBLISHED.md)
