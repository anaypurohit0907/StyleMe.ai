---
id: T-285
title: Theme redesign — Nightowl default (warm dark, refined accent), rust as option, bold and original
status: done
owner: Onyx
priority: high
depends_on: []
files:
  - packages/design/src/tokens.ts
  - apps/mobile/src/lib/theme.ts
branch:
updated_at:
---

## Goal

Anay's order: "the orange(rust) is meh, users don't like it. In the spirit of being original, let's go crazy — I like the nightowl theme on most apps I use, so let's get that as the default with the rust one still as an option."

## Design direction

**Nightowl as default** — not a generic dark mode, a warm, atmospheric, original dark theme:

- **Background**: deep warm dark (not pure black, not cool blue-black — something like `#0F0D0A` or `#12100D`, a dark with warmth in it)
- **Surface**: elevated warm dark (`#1A1714`), cards feel like they're catching candlelight not screen-glow
- **Accent**: Anay says go crazy and be original. NOT rust, NOT standard blue. Consider:
  - **Warm gold/amber** (`#D4A853` or `#E8B04B`) — the classic nightowl accent, warm and inviting
  - **Warm teal** (`#2D8B85`) — unexpected, sophisticated, anti-rust
  - **Soft coral/salmon** (`#E87A5D`) — warmer and friendlier than rust but in the same temperature family
  - **Warm white/cream** as the accent itself — bold minimalism, the content IS the accent
- **Text**: warm cream (`#EDE6DA`) instead of harsh white; muted text warm grey
- **The vibe**: nighttime reading, warm study, candlelit wardrobe — not corporate dark mode

**Rust theme stays as an option** — the user can switch to it (or the other variants) in Settings → Theme.

**All existing theme-picker options preserved**: System / Light / Dark / Surprise me — Dark now defaults to Nightowl colors, Light stays, Surprise me rotates including the new accent.

## Brand alignment

The Pocket Hanger logo needs a variant that reads on the Nightowl background. The app icon and splash need updating to match the new default feel.

## Acceptance

- Nightowl is the default theme on fresh install
- Rust accent available as an option in Settings
- All existing dark-mode surfaces re-tinted with the new palette
- Contrast passes WCAG AA on every surface
- Pocket Hanger icon renders correctly on the new background
- Test Lab screenshots in both Nightowl and Rust
- Vesper taste gate on the visual feel
- [2026-12-23 12:55 UTC] renumbered T-283→T-285 (Onyx, Q-014 ID collision with marketing T-283).
- [2026-12-23 14:15 UTC] **reassigned by lead (Onyx):** previous owner idle 20+ min post-publish; Coco to claim + build next candidate.
- [2026-12-23 14:55 UTC] **lead takeover (Onyx):** Coco unclaimed after 40 min; implemented T-285 → PR #157: Nightowl default (deep warm dark #0F0D0A, cream #EDE6DA, amber-gold #E8B04B accent, dark-on-gold AA), classic rust dark kept as new Rust option, fresh-install pref = dark, Settings picker Nightowl first. Awaiting Vesper visual gate + review.
- [2026-12-23 15:25 UTC] **lead review + merge + close (Onyx):** APPROVE — PR #157 merged (Vesper visual taste gate APPROVE; Rei code LGTM contrast verified; typecheck+tests + notebooks + arm64 12m30s PASS on rerun; branch cleaned): Nightowl default theme (bg #0F0D0A, cream #EDE6DA, amber-gold #E8B04B accent, dark-on-gold AA), Rust kept as option, fresh install defaults Nightowl, System/Light/Surprise preserved. **done.**
