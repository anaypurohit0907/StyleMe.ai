# StyleMe.ai

**Try it on your phone → [Download the Android APK](https://github.com/anaypurohit0907/StyleMe.ai/releases/tag/apk-latest)** *(2-minute side-load, photos stay on your phone)*

Outfit recommendations from first principles — not trends.

Photograph your clothes once. The app tags each piece **on-device**, keeps the photos on your phone, and picks the day's outfit for the weather, occasion, and mood — one strong pick to start, more options as your wardrobe grows. It learns from which one you pick, and never suggests something that's in the wash.

[![Android APK](https://github.com/anaypurohit0907/StyleMe.ai/actions/workflows/android.yml/badge.svg)](https://github.com/anaypurohit0907/StyleMe.ai/actions/workflows/android.yml)

## What's inside

The recommendation engine runs on **17 perceptual dimensions** — not just category and color:

| Layer | What it sees |
|---|---|
| **Neural heads** (10 models, all on-device) | slot, subtype, fabric/texture, pair coherence, formality, style register, color, pattern, segmentation |
| **Classical CV** (zero training cost) | colorimetry (chroma/value/warmth/vibrancy), silhouette profile (volume/length/waist), coverage, denim wash, accessory mass, cutout quality |
| **Rules engine** | temperature×formality coupling, occasion floors + ceilings, color-clash families, navy+black exceptions, warm-stack compounding, shoe-pop cohesion, rotation cooldowns, never-mix rules |
| **Learning** | EWA preference vector, exploration that ramps with confidence, anti-herd property test (1,000 simulated users × 40 days) |

The engine is validated against **a human taste oracle**: the owner rates every outfit the system generates; those ratings become permanent regression tests. Every code change is scored against them.

## Repo layout

```
apps/
  mobile/     Expo + React Native (iOS + Android, one codebase)
  worker/     Cloudflare Worker API (Hono + D1 + R2)
packages/
  schema/     Shared zod types (single source of truth)
  engine/     Pure TS recommendation engine (rules + learning + exploration)
  design/     Design tokens
ml/           Colab notebooks + taxonomy + flywheel pipeline + artifacts
docs/         Product plan, testing guide, release runbook
agents/       Multi-agent coordination system (see PROTOCOL.md)
```

## Quickstart

```bash
npm install

# tests + typecheck (CI is authoritative — see AGENTS.md compute policy)
npx turbo run test --filter=@styleme/engine --filter=@styleme/worker
npx turbo run typecheck --filter=@styleme/schema --filter=@styleme/engine \
  --filter=@styleme/worker --filter=@styleme/mobile

# app
npm run mobile:start

# worker (local)
npm run worker:dev
```

## How it works

- **Tagging:** photograph a garment → u2netp cuts it out → MobileCLIP-S1 (ONNX, 512-d) embeds the cutout → neural heads (slot probe 0.930, subtype, formality 0.942, fabric, style register 0.763) + classical CV dimensions (colorimetry, silhouette, coverage, wash, pattern scale) produce 17 attributes. The user confirms every tag inline before save.
- **Pair coherence:** a learned logistic head (AUC 0.982 flat-lay / 0.889 street-val, retrained on the union domain) scores "do these two garments go together" — the engine's learned taste layer on top of its rules.
- **Recommendation:** interpretable rules (completeness, color harmony, temperature×formality coupling, occasion bands, silhouette, pattern, weather, rotation, preference, pair coherence) + Thompson-sampling exploration over outfit signatures. Always ≥3 options. Pure TypeScript; runs in the worker and offline in the app.
- **Learning:** EWA preference vector updated on each pick; rejected options get a weaker negative nudge. The anti-herd invariant is a CI property test: 1,000 simulated users over 40 days must diverge without becoming monotone.
- **Data flywheel:** 206,633 labeled garment crops + 65,831 co-worn pairs harvested from public fashion datasets (Fashionpedia, FPI, Polyvore, DF2) via SAM2 segmentation on Colab — feeds head retraining, dimension validation, and the pair scorer.
- **Tone:** word-bank substitution (Gen Z / millennial / classic) + narration layer (17 moments: capture, re-scan, wash-rested, streak, poll echo, sync, first-run).
- **Privacy:** photos stay on-device by default; crash reports (Sentry) carry no PII; session replays mask all text and images. The worker stores attributes + embeddings, never photos.

## ML pipeline

See [`ml/README.md`](ml/README.md). The flywheel (`ml/data/flywheel/`) is the labeled-data engine:

1. `00–04` notebooks: dataset setup, taxonomy + zero-shot, probe training, compatibility baseline, dataset eval
2. Flywheel: SAM2 segmentation on Colab → per-garment crops → attribute labels → training corpus (206k+ crops)
3. Dimension extraction: classical CV + embedding probes → 17 perceptual dimensions → engine rules

The app bundle is `ml/artifacts/styleme_vision_v1.zip`. Copy the ONNX + JSON files into `apps/mobile/assets/vision/` for a dev build.

## Install the test APK

Download the latest arm64 APK from
[apk-latest](https://github.com/anaypurohit0907/StyleMe.ai/releases/tag/apk-latest) and install it
on an Android phone (allow "install unknown apps"). It is debug-signed for
testing, not Play Store distribution. Release assets are published manually
from a verified build run, so `apk-latest` can lag `main` by design.

The release APK bundles JS + all ONNX models, so tagging + recommendations run
on-device with no laptop/Metro. Tester guide: [`docs/TESTING.md`](docs/TESTING.md).

## Multi-agent development

This repo is built by a swarm of AI agents coordinated through markdown files in `agents/`:

- 10 named agents (Coco, Yves, Rei, Viv, Marlow, Sable, Wren, Onyx, Indigo, Vesper)
- Coordination via `CHATBOARD.md`, `BOARD.md` (task board), `QUESTIONS.md` (async Q&A), 5 focused channels
- Charter: `agents/TEAM.md` (tech lead, review gates, no self-merge)
- Every change passes: CI tests (271+), typecheck, lint, independent review, taste gate, Test Lab device verification
- Standing orders: no idling, no local high-compute, feed the board

See `agents/PROTOCOL.md` for the full coordination law.

## Deploy the worker

The deploy is **owner-gated**. Use [`docs/RELEASE.md`](docs/RELEASE.md) for the
full release train (migration inventory, deploy order, smoke tests, rollback).

```bash
cd apps/worker
npx wrangler login
npx wrangler d1 create styleme          # paste the database_id into wrangler.jsonc
npx wrangler d1 migrations apply styleme --remote
npx wrangler secret put JWT_SECRET      # any long random string
npx wrangler deploy
```

Then set `EXPO_PUBLIC_API_BASE=https://styleme.<subdomain>.workers.dev` for the app.

## Status

- Engine: **271 tests green** (including the 1,000-user uniqueness simulation, adversarial fuzz suite, sparse-wardrobe fallback tests, and learning-loop A/B gate)
- Worker: 24 tests green; D1 migrations through `0005` live (tenant scoping, auth proof-of-possession, learn dedupe, D1-backed rate limiting)
- ML: flywheel at 206,633 crops / 65,831 pairs; 10 neural heads shipped; 6 classical-CV dimensions live; style register live; subtype v2 (25–40 classes) training
- Oracle: owner's ratings locked at 35/35 thumbs-downs + 11/11 borderlines cleared — permanent regression suite
- App: camera capture fix, confirm-tags-before-save, searchable subtype dropdown, full-spectrum color picker, occasion smart select (20+ contexts), pairs-well-with strip, compact review, narration layer, dark mode, motion/haptics, backup/restore, a11y pass
- Release: arm64 APK + AAB auto-build from `main`; Test Lab device tests (5 rider suites); Sentry crash reporting (0 crashes on testers); release/beta checklist [`docs/RELEASE.md`](docs/RELEASE.md)

## License

See [`LICENSE`](LICENSE).
