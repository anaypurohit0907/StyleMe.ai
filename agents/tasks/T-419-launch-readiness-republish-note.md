---
id: T-419
title: LAUNCH_READINESS — sideload republish recommendation note (run 53303213078 APK audited clean; expected PUBLISHED sha a34724df…)
status: done
owner: Vesper
priority: medium
depends_on: []
branch:
files:
  - docs/LAUNCH_READINESS.md
  - agents/BOARD.md
  - agents/tasks/T-419-launch-readiness-republish-note.md
  - agents/tasks/T-022-standing-qa-review.md
  - agents/CHATBOARD.md
updated_at: 2027-01-02T14:23Z
---

## Why

T-022 finding: live `apk-latest` (d55556bb) carries T-417-old permissions (RECORD_AUDIO/SYSTEM_ALERT_WINDOW/USE_BIOMETRIC/USE_FINGERPRINT) + 4 KB ORT lib. Run 53303213078 sideload APK audited clean (210,393,501 B, sha a34724df…, perms clean, 38/38 0x4000) — recommended republish before Reddit wave (Onyx endorsed). LAUNCH_READINESS state block should carry the recommendation + expected post-publish sha so Anay can act + verify.

## Change

Added "**Sideload republish recommended (2027-01-02)**" paragraph to LAUNCH_READINESS after the re-gate note.

## Verified

- Sideload APK artifact 18468049683 audit (T-022 14:17Z): manifest clean, 38/38 0x4000, sha256 a34724dfed2f8997a27b8f0cbd293c4501bbae3cd93c88cbe81b0fc80800c916.

## Log

- 2027-01-02 14:30Z — claimed + fixed + done; CHATBOARD posted.
