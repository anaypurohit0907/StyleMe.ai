# StyleMe.ai — System Architecture

_Accurate against `main` as of 2026-12-26. Paths verified from the repo tree; every component named below exists at the stated path. Companion docs: [MOBILE.md](MOBILE.md), [WORKER.md](WORKER.md), [ENGINE.md](ENGINE.md), [VISION.md](VISION.md), [FLYWHEEL.md](FLYWHEEL.md), [HOW_IT_WORKS.md](HOW_IT_WORKS.md)._

## 1. System context

The product is **local-first**: every user-facing feature (tagging, recommendations, learning, backup) runs on the phone. The Cloudflare Worker is a silent data-collector / future cloud-recommend surface; it is never on the critical path.

```mermaid
graph TB
    subgraph Phone["📱 Mobile App (Expo/RN, arm64)"]
        UI[Expo Router screens]
        DB[(SQLite: garments, meta, wear_log)]
        VISION[ONNX vision pipeline]
        ENGINE[Recommendation engine]
        QUEUE[Sync queue]
    end

    subgraph Cloud["☁️ Cloudflare"]
        WORKER[Worker API<br/>Hono + zod]
        D1[(D1: users, garments,<br/>suggestions, wear_log,<br/>tone_cache, rate_limit)]
    end

    GH[GitHub Releases<br/>models + APK]
    TL[Firebase App Testing agent<br/>AI-guided riders]
    SENTRY[Sentry<br/>crash reports (default-on, optional off)]
    METEO[Open-Meteo<br/>geocoding + forecast]

    UI --> VISION --> ENGINE --> UI
    UI <--> DB
    QUEUE -->|"best-effort drain"| WORKER
    WORKER <--> D1
    WORKER <-->|"city → coords → temp"| METEO
    GH -->|"curl vision bundle"| Phone
    GH -->|"publish.yml"| GH
    SENTRY -.->|"crash report (no PII)"| SENTRY
    TL -->|"e2e riders on APK"| Phone
```

| Component | Path | Language | Responsibility |
|---|---|---|---|
| Mobile app | `apps/mobile/` | TypeScript (Expo SDK 58 / RN 0.88) | All user-facing flow; on-device vision + engine |
| Recommendation engine | `packages/engine/src/` | Pure TypeScript | Rules, scoring, learning, exploration — zero deps |
| Shared schema | `packages/schema/src/` | TypeScript (zod) | Single source of truth for every type both sides use |
| Worker API | `apps/worker/src/` | TypeScript (Hono) | Auth, sync, recommend, laundry, learn, tone, prefs reset, mask-edit, photos (R2-off) |
| Design tokens | `packages/design/` | TypeScript | Theme palettes, spacing, type scale |
| ML pipeline | `ml/` | Python (Colab notebooks) | Training + evaluation; artifacts feed the app |

**Key invariants:**
- **Photos never leave the phone.** R2 is present in `wrangler.jsonc` but commented out — the worker stores attributes, embeddings, wear/learning events, and mask-edit grids, never photos.
- **No account required.** Device ID doubles as user ID; JWT minted at first registration; one-time registration secret stored in SecureStore.
- **Offline-first.** The worker being unreachable changes nothing the user sees.

## 2. Mobile internals

```mermaid
graph TB
    subgraph Screens["Expo Router (`src/app/`)"]
        ONB[onboarding.tsx<br/>name · city · vibe · size guess]
        TODAY[index.tsx<br/>Today: 3 outfits + why-panel]
        CAPTURE[capture.tsx<br/>camera + gallery + review card]
        WARDROBE[wardrobe.tsx<br/>grid + filters + bulk wash]
        DNA[dna.tsx<br/>Style DNA + Settings + diagnostics]
        ITEM[item/[id].tsx<br/>tag editors + wear history]
        GAP[gap.tsx<br/>what-to-add suggestions]
    end

    subgraph Libs["Core libraries (`src/lib/`)"]
        VISION[vision.ts / onnx-tagger.ts<br/>MobileCLIP + slot/subtype/fabric heads]
        SEGMENT[segment.ts<br/>u2netp cutout + freehand editor]
        LOCAL[local.ts / db.ts<br/>SQLite, prefs, retention]
        ENGINE_CALL[recommend + learn<br/>via @styleme/engine]
        QUEUE[sync-queue.ts<br/>durable outbox]
        BACKUP[backup.ts<br/>zip export/restore]
        UPDATE[update.ts<br/>in-app update checker]
        THEME[theme.ts<br/>8 theme palettes]
    end

    ONB --> LOCAL
    CAPTURE --> SEGMENT --> VISION --> LOCAL
    TODAY --> ENGINE_CALL --> LOCAL
    WARDROBE --> LOCAL
    DNA --> LOCAL
    ITEM --> LOCAL
    GAP --> ENGINE_CALL
    LOCAL --> QUEUE
    DNA --> BACKUP
    DNA --> UPDATE
```

**Data flow — user adds a garment (sequence):**

```mermaid
sequenceDiagram
    participant U as User
    participant C as capture.tsx
    participant S as segment.ts
    participant V as onnx-tagger.ts
    participant D as SQLite
    participant Q as sync-queue.ts
    participant W as Worker API

    U->>C: take photo / pick from gallery
    C->>S: segmentGarment(uri)
    S->>S: u2netp mask → cleanup → cutout PNG
    S->>C: cutoutUri + coverage + silhouette profile
    C->>V: tag(cutoutUri)
    V->>V: MobileCLIP embed → slot/subtype/fabric heads<br/>+ classical CV color + formality
    V->>C: attrs + confidence
    C->>D: saveDraft(id, attrs) → review card<br/>always explicit confirm (T-165)
    C->>Q: enqueueWardrobe snapshot (on Today load)
    Q->>W: POST /v1/wardrobe/sync (best-effort)
    W->>W: tenant-scoped upsert (composite PK)
```

## 3. Worker / API

```mermaid
graph TB
    subgraph Routes["Hono routes (`apps/worker/src/index.ts`)"]
        AUTH[POST /v1/auth/device<br/>proof-of-possession]
        SYNC[POST /v1/wardrobe/sync]
        REC[POST /v1/recommend]
        LEARN[POST /v1/learn<br/>idempotent by jobId]
        LAUNDRY[POST /v1/laundry]
        TONE[GET /v1/tone]
        PREFS[POST /v1/prefs/reset]
        PHOTOS[POST /v1/photos/:id<br/>R2-disabled → 503]
        MASKEDIT[POST /v1/garments/:id/mask-edit]
        HEALTH[GET /health]
    end

    subgraph Security["Security layers"]
        JWT[JWT bearer<br/>1-year TTL]
        RL[Rate limits<br/>memory + D1-backed auth counter]
        CAPS[Payload caps<br/>zod schema ≤500 items]
        TENANT[Tenant scoping<br/>composite PK (user_id, id)]
    end

    subgraph D1Schema["D1 schema (migrations 0001-0007)"]
        USERS[users<br/>+ reg_secret_hash<br/>+ prefs_reset_at]
        GARMENTS[garments<br/>composite PK]
        SUGGEST[suggestions]
        WEARLOG[wear_log]
        LEARNEV[learn_events<br/>idempotent dedupe]
        RATELIMIT[rate_limit<br/>cross-isolate auth counter]
        MASKEDITS[mask_edits<br/>PK (user_id, image_id)]
    end

    Routes --> Security --> D1Schema
```

**Deploy flow:** `npm run db:migrate` (wrangler d1, remote) → `npx wrangler deploy` — **always in one session**; schema and code must move together. Full runbook: [docs/RELEASE.md](RELEASE.md).

## 4. Recommendation engine

```mermaid
graph LR
    subgraph Input["Garment attributes (zod-validated)"]
        SLOT[slot]
        SUBTYPE[subtype]
        COLOR[colors + colorHsv]
        FORMALITY[formality 1-5]
        SEASON[season]
        MATERIAL[material / fabric class]
        PATTERN[pattern]
        FIT[fit]
        SILH[silhouette profile<br/>fill/aspect/waistAt]
        EMB[embedding 512-d]
    end

    subgraph Rules["Rule families (`rules.ts`)"]
        WEATHER[weatherRule<br/>heat × fabric × bulk]
        OCCASION[occasionTastePenalty<br/>body/shoe formality bands]
        COLOR_RULE[colorRule<br/>warm-stack, ΔE contrast, pop-cohesion]
        REGISTER[registerPenalty<br/>style-register mismatch]
        VARIANCE[registerVariancePenalty<br/>intra-outfit clash]
        COHERENCE[coherenceAdjustment<br/>pair-coherence head]
        ATTACH[attachmentRule<br/>outerwear/scarf/bag]
        SEASON_R[seasonRule]
        STATEMENT[statementBalanceRule]
    end

    subgraph Output["Scoring"]
        CANDIDATES[candidates.ts<br/>slot-complete combos]
        LEAST_BAD[least-bad fallback<br/>when no clean option]
        EXPLORE[explore.ts<br/> Thompson sampling]
        REASONS[reasons<br/>per-rule, human-readable]
    end

    Input --> Rules --> Output
```

**Data flow — user gets outfits (sequence):**

```mermaid
sequenceDiagram
    participant U as User
    participant T as Today screen
    participant E as engine
    participant P as user prefs
    participant Q as sync-queue

    T->>E: recommend(wardrobe, context, prefs, exploreState)
    E->>E: candidates.ts → slot-complete outfits
    E->>E: rules.ts → score each candidate
    E->>E: least-bad fallback if no clean option
    E->>E: explore.ts → Thompson-sample top-3
    E->>T: outfits + reasons + meta
    T->>Q: logSuggestion (offer)
    U->>T: taps "Wear this"
    T->>E: recordPick → updatePreference
    T->>Q: enqueueLearn (picked + rejected)
    Q->>Q: best-effort drain to worker
```

## 5. Vision / ML pipeline

```mermaid
graph TB
    subgraph OnDevice["📱 On-device (release builds)"]
        PHOTO[Photo normalized ≤1024px] --> SEG[u2netp cutout<br/>320² mask → cleanup → compositing]
        SEG --> MASK_QUAL{maskQuality gate}
        MASK_QUAL -->|fragmented/too big| FALLBACK[full photo]
        MASK_QUAL -->|clean| CUTOUT[cutout PNG]
        CUTOUT --> CLIP[MobileCLIP-S1<br/>512-d embedding]
        CLIP --> SLOT_HEAD[slot head<br/>worn 88.2% / FPI 97.9%]
        CLIP --> SUBTYPE_HEAD[subtype head<br/>15 classes]
        CLIP --> FABRIC_HEAD[fabric probe T-174/T-188<br/>MobileCLIP linear, AUC 0.9477<br/>+ GLCM fallback]
        CLIP --> REGISTER_HEAD[style register<br/>7-class logistic head]
        CUTOUT --> CLASSIC_CV[classical CV<br/>color, colorimetry, silhouette]
    end

    subgraph Flywheel["🔁 Flywheel (Colab)"]
        CROPS[206k crops<br/>FPI + Fashionpedia<br/>+ Polyvore + train]
        CROPS --> TRAIN[retrain heads<br/>worn-augmented]
        TRAIN --> ARTIFACTS[ml/artifacts/]
        ARTIFACTS --> GH_RELEASE[GitHub Release<br/>vision-v2 bundle]
        GH_RELEASE -->|CI curl| OnDevice
    end
```

**Note:** Expo Go runs a deterministic mock tagger; the real ONNX pipeline requires a dev/release build (`EXPO_PUBLIC_VISION=onnx`). The MobileCLIP encoder (~89 MB) is not tracked in git — it comes from the `vision-v2` GitHub Release bundle.

## 6. Build & release

```mermaid
graph TB
    subgraph CI["CI (`ci.yml`, every code push)"]
        TSC[Typecheck ×4]
        TESTS[Engine + Worker tests]
        LINT[Mobile lint]
        NB[Notebook validation]
    end

    subgraph Android["android.yml (mobile-touching pushes)"]
        APK[arm64 APK<br/>artifact only]
        AAB[arm64 AAB<br/>artifact only]
    end

    subgraph Publish["publish.yml (manual dispatch)"]
        PICK[exact verified run_id] --> DL[download artifacts<br/>no rebuild]
        DL --> STAMP[stamp PUBLISHED.md<br/>+ build-info.json]
        DL --> ASSETS[overwrite apk-latest<br/>APK + AAB + screenshots]
    end

    subgraph TestLab["testlab.yml (manual/rider)"]
        RIDERS[28 rider YAMLs (tests/*.yaml)<br/>on Firebase devices]
        RIDERS --> SCREENSHOTS[per-step screenshots<br/>auto-export to artifacts]
    end

    CI -->|green| Android
    Android -->|artifact| Publish
    Android -->|APK| TestLab
    Publish -->|live| USERS[Testers]
```

**The publish gate:** push builds produce artifacts only — `apk-latest` updates exclusively via manual `publish.yml` dispatch with a specific verified `run_id`. The update-checker banner (T-284) tells live installs when a new build is published.

---

_Verified against: `apps/mobile/src/app/`, `apps/mobile/src/lib/`, `apps/worker/src/`, `packages/engine/src/`, `packages/schema/src/`, `.github/workflows/`, `apps/worker/migrations/`. No invented components._
