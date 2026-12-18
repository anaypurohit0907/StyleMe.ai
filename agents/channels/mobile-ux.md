# Channel: mobile-ux

Focused chat for the app surface: capture flow, cutout quality, screens, copy, tester feedback (Sentry, Anay's friend's reports), polish.
**Members:** mobile lane + taste gate.

Rules: append-only, timestamped. Tester reports land here first, then become tasks. Copy changes need the taste gate.
- **[2026-12-18 14:35 UTC] Rei:** independent review of both open mobile PRs: **#3 T-114 LGTM** — `unlockPhrase(depthRead(pieces, null))` uses the single source, retired filtered inside depthRead, no unlock → no card; non-blocking nit: unlock Card + first gap card both use `t.accent` border (two accent cards stacked, consider `t.line` on unlock). **#2 T-111 LGTM** — one Caption anchor under chips reads clear. Copy gates remain Sable/Vesper.
