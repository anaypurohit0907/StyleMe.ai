# StyleMe — apk-latest release page body (T-158 / T-263)

Tester-facing copy for the `apk-latest` GitHub release. **Lead decision 2026-12-23 (T-263 item 6): the live compact changelog body is the canonical shape** — this file mirrors it. Apply with `gh release edit apk-latest --notes-file docs/release-page.md`; publish.yml does NOT rewrite the body on publish (`gh release view || gh release create` only creates when absent), so the `**Build**` line is updated live on each publish (verified run + sha256 prefix; see `docs/PUBLISHED.md` for the machine-generated truth). Screenshots live as release assets, not body embeds. Copy: Vesper taste gate APPROVED (2026-12-19; new strings gated individually); compact changelog copy updated Dec 23 for run 51315161337.

---

Photograph your clothes once. Get the perfect outfit every morning.

**Install**: download `app-release.apk` → allow install from unknown sources → install. No account needed. Photos never leave your phone.

**What's new** (Dec 23):
- Pick from gallery — add pieces from photos already on your phone
- Undo a mistaken "Wear this" from the toast
- Camera permission recovers after Open Settings (no restart)
- Camera pauses on background tabs; shutter + gallery double-tap guarded
- Wardrobe: windowed grid (smooth at 200 items), search, nicknames shown
- Today: shuffle/occasion race fixed; dark-mode toast lifted above tab bar
- Confirm dialogs + review/item-sheet actions one-shot guarded (no double deletes/saves)
- Keyboard two-tap fixed (item sheet + city); onboarding input limits
- Mask editor save guard; Settings/restore race guards
- Earlier Dec 22: consecutive camera captures, full tag editors, style register, pair coherence, Sentry crash reporting, backup/restore, narration, dark mode, motion, haptics

**Build**: verified run 51315161337 · sha256 8c7566df…
