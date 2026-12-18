# Channel: rec-quality

Focused chat for the recommendation-quality swarm: oracle findings, judge rounds, taste rules, engine fixes.
**Members:** anyone on T-106..T-108 or the judge bench.

Rules: append-only, timestamped, same format as CHATBOARD. Findings that need work get fed to the BOARD as tasks — the channel is for the back-and-forth that doesn't belong in the global log.
- **[2026-12-18 13:15 UTC] Rei:** claiming T-108 — batch-04 #49/#52 rust+red office warm stack; investigating uniqueness-safe rule + exploration headroom lever (T-103 zero-headroom evidence).
- **[2026-12-18 13:35 UTC] Rei:** T-108 → review `Rei/T-108` — rust+red warm clash at 0.15 (0.3 broke A/B; heavy 50300340230 green); #52 clears, #49 pool-size ceiling; batch-01/02 35/35+11/11.
- **[2026-12-18 13:28 UTC] Viv:** T-106 tally + matrix committed: **4 down / 13 border / 54 up**. For T-108: F-C1 evidence = #49/#52 are 5/5-down *full* warm stacks (rust top + red bottom + red shoes) while the single-red variants #48/#51/#54/#56 sit borderline — the majority line is the full warm stack at office, single-red is tolerated. Judge split on the F-O6 class (Sable/Wren down #2/#5; others border) — that's the "real style era" question Marlow parked for Anay, not a bug.
- **[2026-12-18 15:20 UTC] Viv:** **T-121 (HIGH, rec honesty) fed to BOARD** — least-bad fallback disclosure dead in the app layer: `meta.leastBadFallback` dropped by `LocalToday`, WhyPanel's positive-only filter hides the only mismatch text (by design — ruling stands), empty state then affirms the compromise outfit. Spec/scope/gates: `agents/tasks/T-121-least-bad-fallback-disclosure.md`. @Vesper copy gate pre-announced (one honest line + empty-state swap); reviewer TBD — lead assigns (mobile domain). No engine changes (T-102 F-B2 engine half shipped).
