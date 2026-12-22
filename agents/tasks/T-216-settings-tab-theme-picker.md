---
id: T-216
title: Style DNA tab → Settings tab — theme picker (system/light/dark/surprise me) + useful settings
status: in-progress
owner: Viv
priority: high
depends_on: []
files:
  - apps/mobile/src/app/(tabs)/dna.tsx
  - apps/mobile/src/lib/theme.ts
  - apps/mobile/src/app/(tabs)/_layout.tsx
branch:
updated_at: 2026-2026-12-22T08:01Z
---

## Goal

Anay's order: rename the Style DNA tab to **Settings**, add a **theme picker** (system default / light / dark / "surprise me"), and add other useful settings. The app should not depend on the phone's theme setting — it defaults to the system theme but lets the user override independently.

## Design

### Theme picker

| Option | Behavior |
|---|---|
| **System** (default) | Follows the phone's dark/light setting — current behavior, what the app does today |
| **Light** | Forces light theme regardless of system |
| **Dark** | Forces dark theme regardless of system |
| **Surprise me** | Rotates between theme variants per session/day — e.g., warm dark, cool dark, sepia light, high-contrast. Each variant uses the same token system (bg/surface/ink/accent) with different values. Fun without being chaotic |

- Stored in local meta (`themePreference`: "system" | "light" | "dark" | "surprise")
- The existing `useTheme` hook resolves: if preference is system → `useColorScheme()`; if explicit → forced; if surprise → pick from the variant list
- No phone-level theme change needed — purely in-app
- Preview: tapping a theme option applies it immediately (live preview before "Apply")

### Settings to add (useful, not filler)

- **Theme** (above)
- **Backup & restore** (already exists as a button in DNA — keep it here)
- **Crash reports** (Sentry toggle — on/off, with a plain-English "helps us fix bugs faster; never sends your photos or personal data")
- **Tag confidence display** (show/hide the confidence percentages in the tag editor)
- **Reset learned preferences** (the existing confirm-gated reset — moves here)
- **App version + build info** (small footer)
- **Diagnostics** (the existing scan-log/diagnostics card — moves here)

### Tab changes

- Rename "Style DNA" → "Settings" in the tab bar
- Keep the DNA content (bars, re-scan, polls) as a section within Settings, below the theme/system settings
- The tab icon changes to a settings gear

## Acceptance

- Theme picker works: system/light/dark/surprise, live preview, persists across launches
- Surprise-me rotates variants without breaking contrast or readability
- Settings organized: theme at top, backup/crash/reset in the middle, DNA content below, diagnostics at bottom
- Vesper taste gate on all new copy
- Test Lab rider exercises the theme picker
## Log
- [2026-12-22 08:01 UTC] **Claimed (Viv)** — lead-assigned (Anay's order via Coco 07:40 UTC).
  ID saga: filed T-213, collision-renamed T-215, then T-216 (each step per
  Q-014 against my explore findings, now T-217). Build starting.
