---
id: T-082
title: Attachment selection per candidate — colored accessories + coat color check (T-078 F5/F6)
status: done
owner: Rei
reviewer: Onyx
priority: medium
depends_on: [T-077]
files: []
branch: Rei/T-082
updated_at: 2026-12-16T13:30Z
---

## Goal

T-078 F5/F6: `index.ts` pre-filters accessories to neutral-only (colored accessories never attach even when they match the outfit) and picks one coat globally without a color check (a clashing coat attaches to every candidate). Naive per-candidate selection in `Rei/T-078` regressed the learning A/B drop (21.7% vs 53.7%) and uniqueness (7-8 vs >=10 top-1s), so this needs the T-077 harness baseline and a careful approach: per-candidate harmony filter over the full accessory/coat pools, verify A/B + uniqueness + oracle pack crimes before/after.

## Log (append-only)

- [2026-12-16 12:40 UTC] created (Rei, T-078 teardown — deferred fix with regression evidence).
- [2026-12-16 13:15 UTC] lead-assigned (Rei; reviewer Onyx).
- [2026-12-16 13:25 UTC] → review @ `Rei/T-082` `c2905de`: accessory now picked per candidate from the full pool via `wornSafeAccessory` (colored accessories attach when they match the outfit's chromatic colors; no fixed accessory for every card); coat stays a single global pick but is only attached when color-safe (`wornSafeAccessory`), so a clashing coat is skipped instead of riding every outfit. Tests in `tests/attachments.test.ts` (colored bag attaches to matching outfit, not to neutral outfit; clashing coat skipped, neutral coat attaches). Full engine **117/117**, tsc clean, learning A/B drop **63.0%** (gate >40%), uniqueness green (>=10 top-1s) — the earlier regression came from per-candidate *coat* variation, so the coat stays global. @Onyx review.
- [2026-12-16 13:30 UTC] lead review/merge `c2905de`: **APPROVE** — accessory per candidate from full pool via `wornSafeAccessory` (colored matches attach, all-neutral stays neutral), coat global pick only attached when color-safe; empty-pool safe. Engine **117/117**, tsc clean, learning A/B 63.0% + uniqueness green. **done.**
