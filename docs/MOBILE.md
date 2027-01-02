# StyleMe — Mobile app deep dive

Owner: Marlow (mobile domain). Last verified against `apps/mobile` on main, 2026-12-26.

This is the **Expo SDK 58 / React Native 0.88** app that ships to Android (arm64 APK/AAB). Every claim below is verified against source; if code moves, fix the doc (T-368 audits links + drift).

---

## 1. What the app is

StyleMe photographs your clothes, tags them with an **on-device vision pipeline** (MobileCLIP-S1 + probe heads, ONNX), builds a local wardrobe, and recommends outfits via the **pure-TS engine** (`packages/engine`) that runs **offline inside the app** — same code path as the Cloudflare Worker, same rules, same notes. The Worker is a sync/backup/tone layer only; recommendations never require a network round-trip.

Photos stay on the phone by design. The worker stores attributes, embeddings, wear/learning events, and mask-edit grids, never photos (R2 photo backup intentionally disabled).

---

## 2. Route map (Expo Router)

All screens live in `apps/mobile/src/app/`:

```mermaid
graph TD
  ROOT["src/app/_layout.tsx — theme provider, gesture handler, onboarding gate"]
  ONB["/onboarding — first-run DNA (city, vibe chips, wardrobe size)"]
  TABS["(tabs)/_layout.tsx — bottom tab bar"]
  TODAY["(tabs)/index.tsx — Today: pick of the day + undo window"]
  WARD["(tabs)/wardrobe.tsx — wardrobe grid, search/nickname, filters, status"]
  DNA["(tabs)/dna.tsx — taste DNA (reset + confirmation)"]
  CAP["(tabs)/capture.tsx — camera, confirm flow, gallery picker, queue"]
  GAP["/gap — shop-the-gap view with error state"]
  ITEM["/item/[id] — item detail + inline tag editors + wear history"]

  ROOT --> ONB
  ROOT --> TABS
  TABS --> TODAY
  TABS --> WARD
  TABS --> DNA
  TABS --> CAP
  TABS -.-> GAP
  WARD --> ITEM
```

| Route | Screen | Notes |
|---|---|---|
| `/onboarding` | First-run DNA | city, vibe chips, wardrobe size; honest limits on inputs (T-277) |
| `/(tabs)/index` | **Today** | resting wardrobe → pick of the day, undo-wear window (T-278/T-286), failure states (T-132/T-133), resting-wardrobe logic (T-110) |
| `/(tabs)/wardrobe` | Wardrobe grid | SQLite-backed, 200-item scroll (T-269), nickname search (T-276), status filter, bulk actions |
| `/(tabs)/dna` | Taste DNA | reads the preference vector, reset with confirmation + ack-race guard (T-119/T-129/T-139) |
| `/(tabs)/capture` | **Capture** | camera → confirm-before-save → gallery picker → queue (T-165/T-266/T-314) |
| `/gap` | Shop-the-gap | gap screen with proper error state (T-197/T-248) |
| `/item/[id]` | Item detail | full inline tag editors (T-134/T-166), wear stamps, undo, draft protection (T-195/T-198) |

The root layout gates on onboarding completion and installs the active theme; the tab layout owns the bottom chrome.

## 3. Local storage — SQLite schema

Single database `styleme.db` (WAL mode) in `apps/mobile/src/lib/db.ts`:

```mermaid
erDiagram
  garments ||--o{ wear_log : "worn together"
  garments {
    text id PK
    text attrs "JSON GarmentAttrs"
    text status "available/worn/laundry/retired"
    text photo_ref
    text original_ref
    text embedding "JSON (T-169 persistence)"
    integer added_at
    integer last_worn_at
    text corrections "JSON tag corrections"
  }
  wear_log {
    integer id PK
    text garment_ids "JSON array"
    integer worn_at
    text occasion
    integer ts
  }
  suggestions {
    integer id PK
    text offered
    text picked
    text context
    integer ts
  }
  meta {
    text key PK
    text value
  }
```

- **meta** holds device id, auth token, onboarding state, tone profile, theme choice, funnel counters (T-058).
- **Funnel instrumentation**: `getFunnel`/`bumpFunnel` count capture → save → pick events locally; shipped via sync.
- Photos are **files** (not blobs) — `photo_ref` points at on-device media; a media GC (T-204) reclaims orphans.

## 4. On-device vision pipeline

`apps/mobile/src/lib/onnx-tagger.ts` + `apps/mobile/src/vision/`:

1. **MobileCLIP-S1 image encoder** (`mobileclip_s1_image.onnx`, ~89 MB, NOT tracked in git — comes from the `vision-v2` GitHub release bundle that `android.yml` curls into `apps/mobile/assets/vision/`).
2. **Small tracked ONNX models** — five files in git:
   - `slot_background_aug` / `slot_product_mobilenet` / `slot_worn_aug` — slot + worn-state classification
   - `subtype_mobilenet` — 15-class subtype v2 head (T-162)
   - `u2netp.onnx` — U²-Net-p salient-object segmentation (street-retrained cutout, T-214/T-233)
3. **`probes.json` + `prompt_embeddings.json` + `taxonomy.json`** — linear probes (`slot`, `formality`, `color`, `fabric`), zero-shot prompt embeddings, and label space.

Output: `GarmentAttrs` — slot, subtype, colors, pattern, fit, fabric class + confidence, formality, season — plus the embedding used by the engine's pair/taste scoring.

**Two runtime modes (by design):**
- **Expo Go** — deterministic **mock tagger** (product loop works without native modules).
- **Dev/release build** — real ONNX pipeline (`EXPO_PUBLIC_VISION=onnx`).

One-file ONNX only: all weights internalized at export (`save_as_external_data=False`) — external-data `.onnx` pairs were a repeated footgun (T-214/T-232/T-233).

## 5. Capture & confirm flow (the core loop)

1. **Camera** (`(tabs)/capture.tsx`) — one-shot confirm (T-279), camera stays alive across tab switches (T-268), permission-regrant handling (T-267).
2. **Confirm before save (T-165)** — every capture pauses on the review card with **full inline tag editors** (subtype, color picker, pattern, fit, fabric); nothing is saved silently. The auto-save path was deleted; correction is a deliberate act.
3. **Gallery picker (T-266)** — multi-select from the photo library feeds the same confirm card.
4. **Queue** — 3+ captures process sequentially without clobbering (T-314), busy-race guarded (T-252/T-280).
5. **Cutout** — mask editor with adjustable, erasable border (T-289), u2netp-based.

Tag corrections persist on the garment (`corrections` JSON) and are exported to the flywheel (ML training) via sync — not silently rewritten (T-190/T-234).

## 6. Engine usage (offline recommendations)

The app imports `@styleme/engine` directly — raw TS source, no build step. The **Today** flow runs `recommend()` against the local wardrobe + local context (city/weather from the onboarded city, date, occasion smart-select T-167/T-180) and renders:

- the **pick of the day** with the why-panel (human-readable reason lines, T-012),
- **occasion tiles ranked by wardrobe dressability** (T-180 — wardrobe-aware, not fixed templates),
- **least-bad fallback always disclosed honestly** — the engine never shows a silent empty screen (F-B2/T-121),
- a **narration layer** (tone templates, T-076) and a **pairs-well-with strip** (T-169).

## 7. Themes

`packages/design/src/tokens.ts` exports 8 semantic themes over the same token names: **nightowl (default, T-285)**, light, dark, rust, catppuccin, gruvbox, tokyo-night, nord — selectable in settings (T-216/T-291). Dark-mode surfaces are theme-reactive via `useTheme()`; the static `colors` export is the **light** palette only (the T-287 lesson).

## 8. Sync, backup, updates

- **`lib/api.ts`** — thin client for the worker endpoints (`/v1/auth/device`, `/v1/wardrobe/sync`, `/v1/laundry`, `/v1/learn`, `/v1/prefs/reset`, `/v1/garments/:id/mask-edit`, dormant `/v1/recommend`, `/v1/tone`). 401 → re-mint token → retry once (T-211).
- **Backup/restore** (`lib/backup.ts`) — JSON export/import with atomicity + meta whitelist (T-123/T-124/T-212), gap-picker gaps included (T-282).
- **Update checker** (`components/update-banner.tsx`, T-284) — real banner from the release feed; download + **SHA-256 digest verification** before install (T-296). Disabled in Play builds (`EXPO_PUBLIC_PLAY_BUILD=1`, T-384): no release-feed call, no download/install intent.
- **Release train** — `apk-latest` updates only via the manual `publish.yml` (downloads the exact verified run by `run_id`); `android.yml` builds arm64 APK/AAB as workflow artifacts on every `main` push touching `apps/mobile/**`.

## 9. Accessibility

Primitives in `components/ui.tsx` (T-136) + screen-level gaps closed (T-137): labeled controls, screen-reader traits, toast contrast on nightowl (T-287), focus/announcement on async states. Test Lab rider suite exercises the a11y surface (see `docs/TESTING.md`).

## 10. Build config (`app.json`)

- Config plugins: `expo-router`, `expo-splash-screen` (dark splash, Pocket Hanger mark), `expo-camera` (permission string states photos stay on-device). Key dependencies: `expo-sqlite`, `expo-secure-store` (auth token), `expo-haptics`, `onnxruntime-react-native` (vision).
- `apps/mobile/android/` + `ios/` are **generated** (`expo prebuild`) and ignored — configure via `app.json` + plugins only, never by hand.
- **Permission & 16 KB hygiene (T-417/T-418):** `app.json` `android.blockedPermissions` removes `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`, `USE_BIOMETRIC`, `USE_FINGERPRINT`; the `expo-image-picker` plugin sets `microphonePermission:false` (otherwise it adds `RECORD_AUDIO` by default). `app.config.js` strips `REQUEST_INSTALL_PACKAGES` and disables the updater when `EXPO_PUBLIC_PLAY_BUILD=1`; `scripts/patch-ort-16kb.py` appends `-Wl,-z,max-page-size=16384` to the ORT JSI helper CMake target in both CI builds (16 KB page alignment for Play).
- Node ≥ 20 (24 in dev/CI), npm only, TypeScript strict + `noUncheckedIndexedAccess`.

---

Cross-references: `docs/ARCHITECTURE.md` (system view), `docs/ENGINE.md` (rules), `docs/VISION.md` (ML), `docs/WORKER.md` (API), `docs/TESTING.md` (device passes), `docs/archive/PLAN.md` (historical product plan).
