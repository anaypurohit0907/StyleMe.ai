# StyleMe — Worker API deep dive

Owner: Marlow (mobile domain, worker co-owned). Last verified against `apps/worker` on main, 2026-12-26.

The **Cloudflare Worker** (`styleme-api`) is the thin server half of StyleMe: Hono routes over D1, JWT device auth, sync/laundry/learn/tone endpoints. **Recommendations run in the same pure-TS engine, but the app runs them locally** — the worker's `/v1/recommend` is dormant (T-130); the worker never decides outfits for a live user session.

---

## 1. Endpoint map

All routes in `apps/worker/src/index.ts`:

```mermaid
graph LR
  C["Mobile app (lib/api.ts)"] --> H["Hono app"]
  H --> HEALTH["GET /health"]
  H --> AUTH["POST /v1/auth/device"]
  H --> SYNC["POST /v1/wardrobe/sync"]
  H --> REC["POST /v1/recommend (dormant, T-130)"]
  H --> LND["POST /v1/laundry"]
  H --> LRN["POST /v1/learn"]
  H --> RST["POST /v1/prefs/reset"]
  H --> TONE["GET /v1/tone"]
  H --> MASK["POST /v1/garments/:id/mask-edit"]
```

| Route | Auth | Purpose |
|---|---|---|
| `GET /health` | none | liveness (`{ok, ts}`) |
| `POST /v1/auth/device` | registration secret | registers device id + secret → **long-lived HS256 JWT** |
| `POST /v1/wardrobe/sync` | JWT | upsert garments/attrs/embeddings + funnel counters |
| `POST /v1/recommend` | JWT | **dormant** — kept as a compatibility shadow (T-130); local engine is the live path |
| `POST /v1/laundry` | JWT | wear-log + laundry transitions, idempotent (T-041/T-201) |
| `POST /v1/learn` | JWT | preference-vector learning events (explore/exploit bandit) |
| `POST /v1/prefs/reset` | JWT | reset taste DNA server-side (mirrors the local reset, T-139) |
| `GET /v1/tone` | JWT | per-user-per-day tone profile, rate-limited 10/… |
| `POST /v1/garments/:id/mask-edit` | JWT | flywheel mask-edit export (T-168d) |
| `POST /v1/photos/:id` | JWT | optional R2 photo backup — 503 while R2 is disabled (by design); 2 MB data-URI cap, 10/min |

## 2. Auth model

`apps/worker/src/auth.ts`:

- **One-time registration secret** (server-side value) — hashed with SHA-256 and compared constant-time; the device presents the plaintext secret once (`POST /v1/auth/device`) to receive a **long-lived HS256 JWT** keyed by the device id (via `jose`).
- `JWT_SECRET` is a Worker **secret** (≥32 chars, gitignored `.dev.vars` for local dev) — never in `wrangler.jsonc`.
- All authed routes run the shared `auth` middleware → sets `userId` in context.
- This is single-account-per-device proof-of-possession, not multi-account auth (documented limitation).

## 3. D1 schema

Database `styleme` (binding `DB`, id `7d92e3e6-58f1-42e4-91d6-91b5e3b23c71`). Migrations in `apps/worker/migrations/`:

| Migration | Content |
|---|---|
| `0001_init.sql` | `users`, `garments`, `wear_log` (+ a suggestions table) — core schema |
| `0002_tenant_scoping.sql` | `user_id` columns + indexes (multi-device isolation) |
| `0003_auth_device_secret.sql` | registration-secret hash support |
| `0004_learn_dedupe.sql` | idempotent learn delivery (T-041) |
| `0005_rate_limit_buckets.sql` | rate-limit storage |
| `0006_prefs_reset_at.sql` | preference reset timestamps |
| `0007_mask_edits.sql` | mask-edit export table (T-168d) |

```mermaid
erDiagram
  users ||--o{ garments : owns
  users {
    text id PK "device id"
    text locale
    text onboarding "JSON"
    text tone "JSON ToneProfile"
    text prefs "JSON PreferenceVector"
    text explore_state "JSON bandit state"
    integer created_at
  }
  garments {
    text id PK
    text user_id FK
    text attrs "JSON GarmentAttrs"
    text status
    text photo_ref
    text embedding
    integer added_at
    integer last_worn_at
    text corrections "JSON"
  }
  wear_log {
    integer id PK
    text user_id
    text garment_ids "JSON"
    integer worn_at
    text occasion
    integer ts
  }
```

**Photos are never stored.** `photo_ref` is a client-side local path; R2 is intentionally disabled (commented out of `wrangler.jsonc`). The worker stores attributes + embeddings only.

## 4. Rate limiting

`apps/worker/src/rate-limit.ts` — in-memory fixed-window buckets (RATE_BUCKETS) per device/user key on all routes + D1-backed fixed-window counter (`0005_rate_limit_buckets.sql`) on the **auth route only** (the unauthenticated surface — memory limits reset per cold isolate, so the D1 layer is what actually binds; T-045/T-075). Authed routes stay memory-only by design: a D1 roundtrip per request costs more than the exposure. 429 with honest retry semantics; client re-mints on 401 and retries once (T-211).

## 5. Config & deploy

`apps/worker/wrangler.jsonc`:

- `compatibility_date: 2026-01-01`, `nodejs_compat` flag
- D1 binding `DB` → `styleme`
- **No R2 binding** (photos stay on-device, by design)

**Deploy flow (README § "Deploy the worker"):**
1. Apply pending D1 migrations (`wrangler d1 migrations apply styleme --remote`).
2. Set the `JWT_SECRET` secret (`wrangler secret put JWT_SECRET`).
3. `wrangler deploy`.

CI (`ci.yml`) runs worker typecheck + tests on every push; the CI pair is `npx turbo run test --filter=@styleme/engine --filter=@styleme/worker`.

## 6. Test Lab integration

Firebase Test Lab runs device riders from CI (`android.yml` / Test Lab workflow). The upload lane uses a GCP **service account** with `roles/firebaseappdistadmin` + Firestore/Test Lab roles (T-312 — auth via JWT bearer against the SA, upload + screenshot export verified); test invocation hits the monthly quota wall until January (T-313 real-update e2e rider waits for fresh quota).

---

Cross-references: `docs/MOBILE.md` (client side), `docs/ARCHITECTURE.md` (system view), `docs/ENGINE.md` (recommendation rules), `docs/TESTING.md` (device passes), `README.md` § Deploy.
