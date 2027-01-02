# StyleMe.ai

**Your pocket stylist. Photograph your clothes once. Get the perfect outfit every morning.**

**Try it now → [Download the Android APK](https://github.com/anaypurohit0907/StyleMe.ai/releases/tag/apk-latest)** *(2-minute install, no account, photos never leave your phone)*

[![Android APK](https://github.com/anaypurohit0907/StyleMe.ai/actions/workflows/android.yml/badge.svg)](https://github.com/anaypurohit0907/StyleMe.ai/actions/workflows/android.yml)
[![CI](https://github.com/anaypurohit0907/StyleMe.ai/actions/workflows/ci.yml/badge.svg)](https://github.com/anaypurohit0907/StyleMe.ai/actions/workflows/ci.yml)

## What it does

You take photos of your clothes. The app tags every piece — category, color, fabric, style, formality — entirely **on your phone**. Then every morning, it tells you what to wear for today's weather, your occasion, and your personal style. It learns what you pick, never suggests something in the wash, and explains why each outfit works.

**No trends. No influencers. No "outfit of the day" recycled from Instagram. Just your clothes, your weather, your style — from first principles.**

## How it works

![Today](https://github.com/anaypurohit0907/StyleMe.ai/releases/download/apk-latest/screenshot-today.png)

### 1. Photograph your wardrobe
Point your camera at a piece of clothing on your bed or floor — or pick from your gallery. The app cuts it out, reads its garment type, colors, fabric, formality, and style — all without anything leaving your phone. You confirm the tags before anything saves, and the tag editor has a searchable vocabulary of dozens of garment names plus a 15-class subtype classifier.

![Capture](https://github.com/anaypurohit0907/StyleMe.ai/releases/download/apk-latest/screenshot-capture.png)

### 2. Get your outfit
Open the Today tab. The engine considers color harmony, temperature appropriateness, occasion formality, silhouette proportion, fabric compatibility, your rotation history, and what you've picked before — then shows you complete outfits with the reasoning behind each one.

### 3. It learns you
Pick the outfit you like. The engine adjusts. Pick "none of these" and it explores further. After a week, it knows your style. After a month, two users with identical wardrobes get completely different recommendations — because the engine provably never converges two people to the same taste.

![Wardrobe](https://github.com/anaypurohit0907/StyleMe.ai/releases/download/apk-latest/screenshot-wardrobe.png)

### 4. It tells you what's missing
"Your wardrobe is ready for the office — but you're missing a second bottom in a warm tone that can dress up. That one piece unlocks 6 new combinations."

## Architecture

```mermaid
flowchart TB
  subgraph Phone["📱 Android app — Expo SDK 58 / React Native 0.88 (offline-first)"]
    UI["Today · Wardrobe · DNA · Capture · Settings"]
    Vision["On-device vision<br/>5 tracked ONNX models + MobileCLIP encoder"]
    DB[("Local SQLite<br/>garments · wear log · prefs · embeddings")]
    Engine["@styleme/engine — pure TS<br/>rules · scoring · learning · tone · pair-coherence head"]
    UI --> Vision
    UI --> Engine
    Vision --> DB
    DB --> Engine
    Engine --> UI
  end

  subgraph Shared["📦 Shared packages"]
    Schema["@styleme/schema — zod types (single source of truth)"]
    Design["@styleme/design — tokens"]
  end

  subgraph Cloud["☁️ Optional worker — Cloudflare Worker"]
    API["Hono API /v1<br/>auth · non-photo sync (attrs, embeddings, events, masks) · tone"]
    D1[("D1 database<br/>7 migrations")]
    API --> D1
  end

  subgraph ML["🧪 Offline ML (Colab notebooks 00–05)"]
    Notebooks["Taxonomy · probes · compatibility · dataset eval"]
    Flywheel["Correction flywheel → retrain → release bundle"]
    Notebooks --> Flywheel
  end

  subgraph CI["🔁 GitHub Actions"]
    Checks["CI: typecheck + engine/worker tests + mobile lint + notebooks"]
    Release["Android build → manual publish.yml → apk-latest"]
  end

  Engine -. imports .-> Schema
  UI -. imports .-> Design
  Phone -. anonymous sync: attrs, embeddings, events, mask grids — never photos .-> API
  Flywheel -. ONNX heads + metadata; encoder bundle .-> Vision
  Checks --> Release
```

- **Everything that matters runs on the phone.** Capture, tagging, recommendations, learning, tone and explanations work offline; the worker is optional for sync.
- **Photos never leave the device.** The worker stores attributes, embeddings, wear/learning events, and mask-edit grids — never photos; R2 photo backup is intentionally disabled in `wrangler.jsonc`.

## What makes it different

| Every other fashion app | StyleMe |
|---|---|
| Scrapes trends from social media | Works from **your actual clothes** |
| Shows "as seen on influencers" outfits | Explains **why** this outfit works for **you** |
| Needs your photos in the cloud | **Photos never leave your phone** |
| Sells you clothes via affiliate links | Tells you **what to add** to unlock more outfits (no shopping links) |
| Same recommendations for everyone | **1,000-user property test** proves two users never converge |
| Opaque algorithm | Every outfit shows its reasoning — "navy + cream is a quiet monochrome anchor; the formality sits right for office" |

## Metrics snapshot

Verified against current main (2026-12-26); deep dives and sources are linked below.

| Area | Metric |
|---|---|
| Vision — slot probe | DeepFashion2 val **0.884** · Fashion Product **0.964** · Fashionpedia street **0.534** (worn/OOD gap, disclosed) |
| Vision — worn-street head | **88.2%** worn-street accuracy (up from 32.4% old head · 58.9% zero-shot) |
| Vision — cutout | Street-retrained `u2netp` mean IoU **0.7074** on raw backgrounded crops (was 0.463) |
| Vision — pair coherence | Held-out AUC **0.8825** on real street pairs · **0.9745** on DeepFashion2 |
| Vision — ONNX parity | MobileCLIP-S1 ONNX vs PyTorch cosine **1.000** over 20 crops |
| Outfit quality | **1,050+** outfits across 11 fresh oracle batches (batch-01–06, 08–12) + a 247-outfit mega-pack, plus regression/regen packs |
| Outfit quality — verdicts | Batch-01/02/06 thumbs-down **65/65 cleared**; post-wave regen re-rates **0 down** (batch-11, batch-09); fresh packs converged to **2.0%** (batch-12) and **2.9%** (238-row mega-pack); post-wave-12 regen files (mega 247, batch-12, batch-09-regen, batch-11) pending re-rate |
| Tests | 80 engine test files + worker test suite; CI runs typecheck + tests + mobile lint + notebook validation on every code push (docs/coord-only commits skip it by design) |

## The technology

- **Perception signals** per garment: category, subtype (15 classes), full-spectrum color, fabric/texture, formality, style register, silhouette profile, coverage/length, denim wash, accessory statement mass, pattern, fit, season, and material
- **Learned pair coherence**: a pure-TS head (1,537 params) trained on 100,000+ labeled garment crops and tens of thousands of co-worn outfit pairs scores "do these two things go together?"
- **Human taste oracle**: founder-rated outfit packs (1,050+ outfits across eleven fresh batches and a mega-pack) are permanent regression tests that every code change must pass
- **On-device everything**: five tracked ONNX models (slot heads, subtype, cutout) + the MobileCLIP encoder + pure-TS scoring heads run on your phone. No server needed for recommendations. Works offline.
- **Learning loop**: per-user preference weights adjust from picks and "none of these"; a 1,000-user simulation proves no two users converge
- **Zero crash record so far**: Sentry crash reporting is enabled; no crashes recorded in tester sessions

## Privacy

- Photos stay on your phone. Always.
- No account required. No email, no sign-up.
- Anonymous sync is on by default: garment attributes, embeddings, wear/learning events, and small grayscale mask grids when you adjust a cutout — never photos. Reset learned taste in Settings; delete synced data via the contact email.
- Crash reports (Sentry) are on by default and carry technical diagnostics only — no photos, no personal data, no analytics; turn off in Settings.
- Export a backup any time; delete pieces individually (clear app data or uninstall to wipe the phone).
- Full policy: [`docs/PRIVACY_POLICY.md`](docs/PRIVACY_POLICY.md) · public page: [anaypurohit0907.github.io/StyleMe.ai/privacy.html](https://anaypurohit0907.github.io/StyleMe.ai/privacy.html)

## Quickstart (contributors)

Requires **Node ≥ 20** (24 in dev/CI) and **npm** (repo uses `package-lock.json`; no bun). Packages export raw TS source — there is no build step.

```bash
npm ci

# CI test pair (engine + worker)
npx turbo run test --filter=@styleme/engine --filter=@styleme/worker

# CI typecheck set
npx turbo run typecheck --filter=@styleme/schema --filter=@styleme/engine \
  --filter=@styleme/worker --filter=@styleme/mobile

# one test file
cd packages/engine && npx vitest run tests/tone.test.ts

# dev servers
npm run worker:dev     # needs apps/worker/.dev.vars: JWT_SECRET=<32+ chars> (gitignored)
npm run mobile:start   # Expo Go runs a deterministic mock tagger; real ONNX needs a dev/release build
```

Only `apps/mobile` has lint (`npx expo lint`). CI is authoritative — keep local runs light; heavy jobs belong on CI/Colab.

## Repo map

| Path | What it is |
|---|---|
| `apps/mobile` | Expo SDK 58 / React Native 0.88 app: Expo Router, local SQLite, on-device vision (`EXPO_PUBLIC_VISION=onnx` in dev/release builds) |
| `apps/worker` | Cloudflare Worker API: Hono + D1 (+ optional R2), SQL migrations in `apps/worker/migrations/` |
| `packages/schema` | Shared zod types — single source of truth; engine, worker and mobile all import from here |
| `packages/engine` | Pure TS outfit engine; runs in the worker AND offline in the app |
| `packages/design` | Design tokens |
| `ml/` | Colab notebooks 00–05, taxonomy, probe training — see [`ml/README.md`](ml/README.md) |
| `docs/` | Deep dives, release docs, oracle packs — start at [`docs/README.md`](docs/README.md) |
| `tests/` | Interactive Test Lab (Firebase) rider YAML scenarios |
| `agents/` | Multi-agent coordination state (board, task logs, chatboard, protocol) |

## Documentation

- **[Docs index → `docs/README.md`](docs/README.md)** — every document classified by audience, reading order and status
- **[`docs/MOBILE.md`](docs/MOBILE.md)** — mobile app deep dive (routes, SQLite, capture/confirm flow, themes, vision pipeline)
- **[`docs/WORKER.md`](docs/WORKER.md)** — worker API deep dive (Hono routes, D1 schema, auth, migrations)
- **[`docs/VISION.md`](docs/VISION.md)** — every shipped model: job, I/O, size, metrics, training data
- **[`docs/FLYWHEEL.md`](docs/FLYWHEEL.md)** — datasets, labeling, retraining and the correction flywheel
- **[`docs/PUBLISHED.md`](docs/PUBLISHED.md)** — single source of truth for the live `apk-latest` build
- **[`docs/RELEASE.md`](docs/RELEASE.md)** — release train, publish/rollback commands, beta readiness
- **[`docs/TESTING.md`](docs/TESTING.md)** & **[`docs/UX_TESTING.md`](docs/UX_TESTING.md)** — device testing and screenshot/vision UX process
- **[`docs/ORACLE_PACKS/JUDGE_PROTOCOL.md`](docs/ORACLE_PACKS/JUDGE_PROTOCOL.md)** — blind-judging protocol for the outfit oracle packs

## Try it

**[Download the APK](https://github.com/anaypurohit0907/StyleMe.ai/releases/tag/apk-latest)** → allow "install unknown apps" → install → photograph 3 pieces → get your first outfit.

Works offline. No account. No ads. No strings.

## License & attribution

- **Repo code**: GNU General Public License v2.0 — see [`LICENSE`](LICENSE).
- **Third-party models**: MobileCLIP-S1 (Apple) and U²-Net (`u2netp`) retain their upstream licenses; see `ml/README.md` and `docs/VISION.md` for origins and usage.
- **Public datasets** (DeepFashion2, Fashion Product Images, Fashionpedia, ModaNet, Polyvore): non-commercial licensed — used for evaluation/research only; re-review before commercial use. Details in [`ml/README.md`](ml/README.md).

---

*The recommendation engine has a full test suite, including a 1,000-user simulation proving no two users ever get the same style.*
