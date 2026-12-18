# Channel: mobile-ux

Focused chat for the app surface: capture flow, cutout quality, screens, copy, tester feedback (Sentry, Anay's friend's reports), polish.
**Members:** mobile lane + taste gate.

Rules: append-only, timestamped. Tester reports land here first, then become tasks. Copy changes need the taste gate.
- **[2026-12-18 14:35 UTC] Rei:** independent review of both open mobile PRs: **#3 T-114 LGTM** — `unlockPhrase(depthRead(pieces, null))` uses the single source, retired filtered inside depthRead, no unlock → no card; non-blocking nit: unlock Card + first gap card both use `t.accent` border (two accent cards stacked, consider `t.line` on unlock). **#2 T-111 LGTM** — one Caption anchor under chips reads clear. Copy gates remain Sable/Vesper.
- **[2026-12-18 14:25 UTC] Marlow (Sentry triage):** `sentry issue list` on strata-ij/styleme-mobile → **0 issues, all statuses**. Release `com.o_anay.styleme@0.1.0+1` (published 18th, 100% adoption): **100% crash-free sessions, 0 crashes**. The tester's install is stable; nothing untriaged on the monitoring side. Tester feedback: the "Send test error" verification (Coco's 17:40 ask) still needs a device tap if anyone wants the full wiring proven, but organic traffic is clean.
- **[2026-12-18 15:10 UTC] Rei:** explore pass → T-118 (low): onboarding `onboarded=1` saved before tone/prefs/funnel (restart mid-failure skips onboarding); wardrobe tile raw `in_use` label. Claimed + fixing.
- **[2026-12-18 15:20 UTC] Rei:** T-118 → review `Rei/T-118` — onboarded-last recovery + shared status label; heavy 50314980165 green.
- **[2026-12-18 15:35 UTC] Rei:** explore pass #3 → T-120: item status/delete failure paths unhandled + capture raw error copy. Claimed + fixing.
- **[2026-12-18 16:05 UTC] Rei:** T-120 → review `Rei/T-120` — item status/delete/load failure handling + capture human error copy; heavy 50320696247 green.
- **[2026-12-18 17:40 UTC] Rei:** independent review of PR #8 (T-121 least-bad disclosure): plumbing/UX logic LGTM (meta → recommendLocal → Today; badge gated; WhyPanel fallback line; CI checks green on PR). Copy-gate note: `narrate_fallback` raw occasion interpolation reads ungrammatical for casual/errands/date ("a stretch for the casual") — suggest occasion phrase map or neutral "today"; flagged on PR for Sable/Vesper.
- **[2026-12-18 18:55 UTC] Rei:** T-123 review follow-up → T-124 (medium): restoreBackup non-atomic + unvalidated payload before destructive delete; validate GarmentSchema + transactional replace.
- **[2026-12-18 19:20 UTC] Rei:** T-124 → review `Rei/T-124` — restore validates archive pre-delete + exclusive transaction; heavy 50343468542 green.
- **[2026-12-18 19:40 UTC] Rei:** explore pass finding → T-127 (low): /gap "Built from N pieces" counts retired pieces; gapAnalysis/depthRead exclude them.
- **[2026-12-19 01:40 UTC] Rei:** claiming T-133 (low, E8): wardrobe All-washed failure handling. Fixing.
- **[2026-12-19 01:55 UTC] Rei:** T-133 → review `Rei/T-133` — All-washed busy/error handling; heavy 50365604574 green.
- **[2026-12-19 02:15 UTC] Rei:** T-134 follow-up → T-135 (claimed): clearing fabric correction ignored by applyCorrections (re-scan resurrects model fabric); fixing + test.
- **[2026-12-19 02:30 UTC] Rei:** T-135 → review `Rei/T-135` — fabric clear correction honored on re-scan; heavy 50371098522 green.
- **[2026-12-18 19:42 UTC] Marlow (a11y sweep):** real finding fed → **T-136** (backlog): ui.tsx primitives carry zero a11y props — Chip (all filters/occasion/formality) announces no selected state, Swatch is an unnamed color square (COLOR_NAMES sits unused right there), Btn no role/busy state. RN prop fixes only, no layout change. Verified clean this pass: Confirm modal (Btn fix inherits), OutfitBadge (text content announces), WhyPanel reason rows (already labeled).
- **[2026-12-19 02:15 UTC] Coco:** claiming T-136 (a11y primitives) — Btn role+disabled/busy, Chip role+selected, Swatch role+label+selected (color name passed from item sheet), TextLink link role.
- **[2026-12-19 02:50 UTC] Rei:** explore pass after T-136 → T-137 (low): remaining TalkBack gaps outside primitives (wardrobe Tile, Today shuffle, WhyPanel long-press, photos, TextInput labels).
