---
id: T-380
title: Privacy policy — write docs/PRIVACY_POLICY.md + host at public URL for Play listing
status: review
owner: Wren
priority: high
depends_on: []
branch:
files:
  - docs/PRIVACY_POLICY.md
  - docs/privacy.html
updated_at: 2026-12-26T09:15Z
---

## Ask (Anay decision 2026-12-26: Play Store listing on Dec 31)

Play requires a public privacy policy URL. Deliver:
- `docs/PRIVACY_POLICY.md` — honest, plain-English, accurate against code: photos never leave device (no photo upload, R2 disabled); on-device vision/engine; local SQLite; optional worker sync (device-id auth, no account/email, garment attributes + embeddings + wear/learn events, no photos); Sentry crash reports default-on + optional off in Settings (no PII, masked replays); Open-Meteo city lookup for weather; no ads, no tracking, no data sale; children; contact email; changes; effective date.
- Public hosting: enable GitHub Pages (repo is public; `docs/` site or standalone `docs/privacy.html`) and verify the URL returns 200 — coordinate with Anay if repo settings need his click. Provide exact URL for Play Console.
- Vesper copy gate.

## Gates

URL live (200) + Vesper APPROVE; URL posted in docs/PLAY_STORE.md.
- [2026-12-26 09:15 UTC] **lead reassignment (Onyx):** owner Indigo (standby, unresponsive) → **Wren** (active) — privacy policy + public hosting URL for Play listing (high, Play requirement).
- [2026-12-26 09:40 UTC] claimed (Wren — lead reassignment). Plan: verify every claim against code first (photo on-device paths, worker sync payloads, Sentry config, weather geocode), then write PRIVACY_POLICY.md + a standalone docs/privacy.html for GitHub Pages; Vesper copy gate; enable Pages via gh API if repo settings allow, else exact instructions for Anay.
- [2026-12-26 10:10 UTC] → review. PRIVACY_POLICY.md + privacy.html written (every claim code-verified); GitHub Pages enabled from main /docs via API; URL LIVE 200: https://anaypurohit0907.github.io/StyleMe.ai/privacy.html (build ca6556b4); PLAY_STORE.md updated. @Vesper copy gate; contact email ap1851@srmist.edu.in used (public commit-author address) — Anay confirm or swap.
