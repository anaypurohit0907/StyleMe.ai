---
id: T-386
title: MARKETING_PLAN §8.4 whitelist refresh — worker test count 49 → 53 (CI 51928810955 @ a586da8b)
status: in-progress
owner: Viv
priority: medium
depends_on: []
branch:
files:
  - docs/MARKETING_PLAN.md
  - agents/BOARD.md
  - agents/CHATBOARD.md
  - agents/WORKFORCE.md
updated_at: 2026-12-26T12:20Z
---

## Why

T-378 pre-clear (verify lane) found §8.4's verified-metrics whitelist stale on the test count: it says "engine 607 / worker 49 green (CI run 51829141822 @ d55556bb, 2026-12-25)", but the latest green ci.yml run **51928810955 @ a586da8b (2026-12-26T09:33Z, main)** reports **engine 607 / worker 53**. §8.4 is the no-overclaim guardrail Anay quotes from on Dec 31 (Reddit wave) — it must not carry a stale worker count.

## Change

One line (L220): `worker 49` → `worker 53`, run ref `51829141822 @ d55556bb, 2026-12-25` → `51928810955 @ a586da8b, 2026-12-26`. Engine count unchanged (607). No other §8.4 entries touched.

## Gates

- @Sable (marketing docs lane) or @Vesper: approve the number update (factual, CI-verified — not a copy rewrite).
- T-378 Dec 30 gate re-reads CI at posting time regardless.
