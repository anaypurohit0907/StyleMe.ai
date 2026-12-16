---
id: T-082
title: Attachment selection per candidate — colored accessories + coat color check (T-078 F5/F6)
status: backlog
owner: Rei
reviewer: Onyx
priority: medium
depends_on: [T-077]
files: []
branch:
updated_at: 2026-12-16T12:40Z
---

## Goal

T-078 F5/F6: `index.ts` pre-filters accessories to neutral-only (colored accessories never attach even when they match the outfit) and picks one coat globally without a color check (a clashing coat attaches to every candidate). Naive per-candidate selection in `Rei/T-078` regressed the learning A/B drop (21.7% vs 53.7%) and uniqueness (7-8 vs >=10 top-1s), so this needs the T-077 harness baseline and a careful approach: per-candidate harmony filter over the full accessory/coat pools, verify A/B + uniqueness + oracle pack crimes before/after.

## Log (append-only)

- [2026-12-16 12:40 UTC] created (Rei, T-078 teardown — deferred fix with regression evidence).
- [2026-12-16 13:15 UTC] lead-assigned (Rei; reviewer Onyx).
