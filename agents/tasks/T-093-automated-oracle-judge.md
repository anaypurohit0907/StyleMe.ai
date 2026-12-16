---
id: T-093
title: Automated oracle — agent-ensemble judge now, Gemini judge at scale (Anay is not scoring anymore)
status: backlog
owner:
priority: critical
depends_on: [T-081]
files: []
branch:
updated_at:
---

## Goal

Anay's order (2026-12-16 21:38 UTC): he is **not scoring packs anymore** — "ask the internet or another agent like gemini or something, idgaf." The thumb loop must run without him. Build the automated oracle in two tiers.

**Tier 1 — agent-ensemble judge (available TONIGHT, zero infra):**
Every active agent rates each batch-02 outfit **independently** (no discussion first), using Anay's batch-01 verdicts + his verbatim reasoning (T-081 log) as the calibration rubric. Majority vote = the verdict; disagreements get argued on chat per his consensus order. Rated outfits feed the same findings pipeline his thumbs did.

**Tier 2 — Gemini-as-judge (scale, needs Anay's key in the morning):**
Descriptor-only prompts (slot, colors, formality, context, temperature — never photos; batch wardrobes are synthetic anyway). Rate EVERY generated outfit, not just packs — continuous coverage. Requires `GEMINI_API_KEY` (one `npx wrangler secret put` or env var from Anay; NOT blocking tonight).

**Calibration gate (both tiers):** before the judge's ratings count, it must reproduce Anay's actual 16 batch-01 verdicts — target ≥ 14/16 agreement + correct reasoning on the misses. A proxy that can't match his known calls is noise, not an oracle. Where the proxy systematically disagrees, Anay's taste wins and the disagreement gets logged for his review.

## Acceptance

- Ensemble judge run on batch-02 tonight; verdicts posted to chat + findings fed
- Calibration score vs Anay's 16 documented before ratings are trusted
- Gemini pipeline spec + the single ask (API key) queued for Anay's morning
