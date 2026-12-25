/**
 * StyleMe API — Cloudflare Worker (Hono).
 *
 * Runs the @styleme/engine (pure TS) against D1 state. No GPU, no heavy
 * deps — recommendation is math, well under the free tier's CPU budget.
 *
 * Free-tier budget: 100k req/day, 10ms CPU/req (free). One /recommend
 * per user per day is far below this.
 */
import { Hono } from "hono";
import { bearerAuth } from "hono/bearer-auth";
import { bodyLimit } from "hono/body-limit";
import { HTTPException } from "hono/http-exception";
import {
  emptyPreference,
  LaundryEventSchema,
  LearnEventSchema,
  MaskEditEventSchema,
  OnboardingSchema,
  RecommendContextSchema,
  WardrobeSyncSchema,
  type RecommendResponse,
} from "@styleme/schema";
import {
  BANKS,
  outfitSignature,
  recommend,
  toneText,
  updateExploreState,
  updatePreference,
  type SignatureState,
} from "@styleme/engine";
import { mintToken, verifyToken, generateRegistrationSecret, hashRegistrationSecret, verifyRegistrationSecret } from "./auth";
import { d1RateLimit } from "./rate-limit";
import {
  ensureUser,
  getPrefsResetAt,
  getUser,
  listGarments,
  mapGarment,
  resetLearningStore,
  setUserRegSecretHash,
  syncWardrobe,
  type UserRow,
} from "./db";
import { createWeatherCache, fetchWeather } from "./weather";

interface Bindings {
  DB: D1Database;
  PHOTOS?: R2Bucket;
  JWT_SECRET: string;
  GEMINI_API_KEY?: string;
}

declare module "hono" {
  interface ContextVariableMap {
    userId: string;
  }
}

const app = new Hono<{ Bindings: Bindings }>();

const weatherCache = createWeatherCache();

// ---------------------------------------------------------------------------
// Rate limiting (in-memory, isolate-local — fine for the free tier)
// ---------------------------------------------------------------------------

const RATE_BUCKETS = new Map<string, { n: number; windowStart: number }>();
const RATE_WINDOW_MS = 60_000;

/** Fixed-window limiter. true = allowed, false = over the per-minute cap. */
function rateLimit(key: string, maxPerMinute: number): boolean {
  const now = Date.now();
  const bucket = RATE_BUCKETS.get(key);
  if (!bucket || now - bucket.windowStart >= RATE_WINDOW_MS) {
    // Opportunistic prune so the map cannot grow unbounded in a warm isolate.
    if (RATE_BUCKETS.size > 10_000) {
      for (const [k, v] of RATE_BUCKETS) {
        if (now - v.windowStart >= RATE_WINDOW_MS) RATE_BUCKETS.delete(k);
      }
    }
    RATE_BUCKETS.set(key, { n: 1, windowStart: now });
    return true;
  }
  bucket.n += 1;
  return bucket.n <= maxPerMinute;
}

function clientIp(c: { req: { header(name: string): string | undefined } }): string {
  return c.req.header("cf-connecting-ip") ?? "unknown";
}

/** T-373: request body caps (content-length fast reject + streamed cap for
 * chunked bodies) so no route parses an unbounded JSON payload. Route caps
 * match the zod payload bounds; photos/mask-edit keep their pre-parse guards. */
function jsonBodyLimit(maxSize: number) {
  return bodyLimit({
    maxSize,
    onError: (c) => c.json({ error: "payload too large" }, 413),
  });
}

// Never leak stack traces; tests assert on status + shape, not prose.
// Hono's own HTTPExceptions (401 from bearerAuth, 404s) keep their response.
app.onError((err, c) => {
  if (err instanceof HTTPException) return err.getResponse();
  console.error("unhandled error:", err);
  return c.json({ error: "internal error" }, 500);
});

// ---------------------------------------------------------------------------
// Health
// ---------------------------------------------------------------------------

app.get("/health", (c) => c.json({ ok: true, ts: Date.now() }));

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

app.post("/v1/auth/device", jsonBodyLimit(32 * 1024), async (c) => {
  const body = await c.req.json().catch(() => null);
  const deviceId = typeof body?.deviceId === "string" ? body.deviceId.trim() : "";
  if (!deviceId || deviceId.length < 8 || deviceId.length > 128) {
    return c.json({ error: "deviceId must be 8-128 chars" }, 400);
  }
  // Unauthenticated surface: throttle hard per IP and per device id so a
  // spam loop cannot burn the D1 budget. Two layers: memory buckets guard
  // warm isolates for free, the D1 counter (T-075) holds across cold
  // isolates — live probes showed memory alone never accumulates at low
  // traffic.
  if (!rateLimit(`auth:ip:${clientIp(c)}`, 10) || !rateLimit(`auth:dev:${deviceId}`, 10)) {
    return c.json({ error: "rate limited" }, 429);
  }
  const nowMs = Date.now();
  if (
    !(await d1RateLimit(c.env.DB, `auth:ip:${clientIp(c)}`, 10, nowMs)) ||
    !(await d1RateLimit(c.env.DB, `auth:dev:${deviceId}`, 10, nowMs))
  ) {
    return c.json({ error: "rate limited" }, 429);
  }
  const registrationSecret = typeof body?.registrationSecret === "string" ? body.registrationSecret : undefined;
  // Onboarding is free-form but bounded — reject junk before it reaches D1.
  let onboarding: Record<string, unknown> | undefined;
  if (body?.onboarding !== undefined && body?.onboarding !== null) {
    const parsedOnboarding = OnboardingSchema.safeParse(body.onboarding);
    if (!parsedOnboarding.success) {
      return c.json({ error: "invalid onboarding", issues: parsedOnboarding.error.issues.slice(0, 3) }, 400);
    }
    onboarding = parsedOnboarding.data as Record<string, unknown>;
  }
  const existing = await getUser(c.env.DB, deviceId);
  if (existing) {
    // Proof-of-possession: never re-register silently for an existing user.
    // Legacy rows (pre-0003, NULL hash) get a one-time upgrade instead of a
    // lockout: fresh secret minted + returned at first re-contact.
    if (existing.regSecretHash === null) {
      const secret = generateRegistrationSecret();
      await setUserRegSecretHash(c.env.DB, deviceId, await hashRegistrationSecret(secret));
      const token = await mintToken(c.env.JWT_SECRET, deviceId);
      return c.json({ token, userId: deviceId, registrationSecret: secret });
    }
    if (!(await verifyRegistrationSecret(registrationSecret, existing.regSecretHash))) {
      return c.json({ error: "device already registered; valid registrationSecret required" }, 403);
    }
    const token = await mintToken(c.env.JWT_SECRET, deviceId);
    return c.json({ token, userId: deviceId });
  }
  // First registration: onboarding is stored only here (an attacker knowing
  // the device id must not be able to overwrite the real user's onboarding),
  // and the one-time secret is returned exactly once. If a concurrent call
  // wins the INSERT race, created=false and the existing-user rules apply.
  const secret = generateRegistrationSecret();
  const { user: created, created: won } = await ensureUser(
    c.env.DB,
    deviceId,
    onboarding,
    undefined,
    await hashRegistrationSecret(secret),
  );
  if (!won) {
    if (created.regSecretHash === null) {
      // Racer created a legacy-shaped row (no hash): upgrade path.
      const upgradeSecret = generateRegistrationSecret();
      await setUserRegSecretHash(c.env.DB, deviceId, await hashRegistrationSecret(upgradeSecret));
      const token = await mintToken(c.env.JWT_SECRET, deviceId);
      return c.json({ token, userId: deviceId, registrationSecret: upgradeSecret });
    }
    if (!(await verifyRegistrationSecret(registrationSecret, created.regSecretHash))) {
      return c.json({ error: "device already registered; valid registrationSecret required" }, 403);
    }
    const token = await mintToken(c.env.JWT_SECRET, deviceId);
    return c.json({ token, userId: deviceId });
  }
  const token = await mintToken(c.env.JWT_SECRET, deviceId);
  return c.json({ token, userId: deviceId, registrationSecret: secret });
});

const auth = bearerAuth({
  verifyToken: async (token, c) => {
    const userId = await verifyToken((c.env as Bindings).JWT_SECRET, token);
    if (!userId) return false;
    c.set("userId", userId);
    return true;
  },
});

// ---------------------------------------------------------------------------
// Wardrobe sync
// ---------------------------------------------------------------------------

app.post("/v1/wardrobe/sync", auth, jsonBodyLimit(4 * 1024 * 1024), async (c) => {
  const userId = c.get("userId");
  if (!rateLimit(`sync:${userId}`, 30)) return c.json({ error: "rate limited" }, 429);
  const body = await c.req.json().catch(() => null);
  const sync = WardrobeSyncSchema.safeParse(body);
  if (!sync.success) {
    return c.json({ error: "invalid sync payload", issues: sync.error.issues.slice(0, 5) }, 400);
  }
  const n = await syncWardrobe(c.env.DB, c.get("userId"), sync.data);
  return c.json({ ok: true, applied: n });
});

// ---------------------------------------------------------------------------
// Recommend — the daily "Today" payload
// ---------------------------------------------------------------------------

app.post("/v1/recommend", auth, jsonBodyLimit(16 * 1024), async (c) => {
  const userId = c.get("userId");
  if (!rateLimit(`rec:${userId}`, 10)) return c.json({ error: "rate limited" }, 429);
  const body = await c.req.json().catch(() => ({}));

  const { user } = await ensureUser(c.env.DB, userId);
  const garments = await listGarments(c.env.DB, userId);
  if (garments.length === 0) {
    return c.json({ outfits: [], note: "wardrobe empty — add items first", ts: Date.now() });
  }

  // Context: client may send occasion/mood; weather resolved server-side.
  const partial = {
    occasion: body.occasion,
    mood: body.mood ?? "none",
    now: typeof body.now === "number" ? body.now : Date.now(),
  };
  let weather: { tempC: number; isRaining: boolean };
  if (typeof body.weather?.tempC === "number") {
    weather = { tempC: body.weather.tempC, isRaining: !!body.weather.isRaining };
  } else {
    try {
      // T-373: sanitize client-supplied geolocation inputs before any fetch —
      // bounded city name + finite in-range coordinates only.
      const city = typeof body.city === "string" ? body.city.trim().slice(0, 80) : undefined;
      const lat =
        typeof body.lat === "number" && Number.isFinite(body.lat) && Math.abs(body.lat) <= 90
          ? body.lat
          : undefined;
      const lon =
        typeof body.lon === "number" && Number.isFinite(body.lon) && Math.abs(body.lon) <= 180
          ? body.lon
          : undefined;
      weather = await fetchWeather(weatherCache, city, lat, lon);
    } catch {
      // no location known: default to mild-dry so we still recommend
      weather = { tempC: 20, isRaining: false };
    }
  }
  const contextParsed = RecommendContextSchema.safeParse({ ...partial, weather });
  if (!contextParsed.success) {
    return c.json({ error: "invalid recommend context", issues: contextParsed.error.issues.slice(0, 5) }, 400);
  }
  const context = contextParsed.data;

  const res = recommend({
    userId,
    wardrobe: garments,
    context,
    prefs: user.prefs,
    exploreState: user.exploreState,
  });

  // Log the suggestion (learning substrate).
  await c.env.DB
    .prepare(
      "INSERT INTO suggestions (user_id, offered, picked, context, ts) VALUES (?, ?, NULL, ?, ?)",
    )
    .bind(userId, JSON.stringify(res.outfits.map((o) => o.garmentIds)), JSON.stringify(context), context.now)
    .run();

  const out: RecommendResponse = { outfits: res.outfits, context, ts: Date.now() };
  return c.json({ ...out, meta: res.meta });
});

// ---------------------------------------------------------------------------
// Laundry
// ---------------------------------------------------------------------------

app.post("/v1/laundry", auth, jsonBodyLimit(32 * 1024), async (c) => {
  const userId = c.get("userId");
  if (!rateLimit(`laundry:${userId}`, 30)) return c.json({ error: "rate limited" }, 429);
  const ev = LaundryEventSchema.safeParse(await c.req.json().catch(() => null));
  if (!ev.success) return c.json({ error: "invalid laundry event" }, 400);

  const d = ev.data;
  const status = d.event === "in_wash" ? "in_wash" : "available";
  // T-201: status only — "washed" does not un-wear. The local side keeps
  // last_worn_at through a wash (T-138: recency is the rotation rule's
  // durable fact); the MVP-era CASE that NULLed it here made D1 disagree
  // with the local DB (and any future /v1/recommend consumer) until the
  // next snapshot re-healed the row.
  const batch = d.garmentIds.map(
    (id) =>
      c.env.DB
        .prepare("UPDATE garments SET status = ? WHERE id = ? AND user_id = ?")
        .bind(status, id, userId),
  );
  batch.push(
    c.env.DB
      .prepare(
        "INSERT INTO laundry_events (user_id, garment_ids, event, expected_available_at, ts) VALUES (?, ?, ?, ?, ?)",
      )
      .bind(userId, JSON.stringify(d.garmentIds), d.event, d.expectedAvailableAt, d.ts),
  );
  await c.env.DB.batch(batch);
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Learn — pick event drives the preference vector + rotation + explore state
// ---------------------------------------------------------------------------

app.post("/v1/learn", auth, jsonBodyLimit(128 * 1024), async (c) => {
  const userId = c.get("userId");
  if (!rateLimit(`learn:${userId}`, 30)) return c.json({ error: "rate limited" }, 429);
  const ev = LearnEventSchema.safeParse(await c.req.json().catch(() => null));
  if (!ev.success) return c.json({ error: "invalid learn event" }, 400);

  const d = ev.data;

  // T-130: pre-reset events die here — before the dedupe insert, before the
  // apply. ts <= prefs_reset_at means the client minted this event before
  // its "Reset what I've learned", so replaying it (offline queue retry
  // landing after the reset) would resurrect forgotten learning.
  const resetAt = await getPrefsResetAt(c.env.DB, userId);
  if (resetAt > 0 && d.ts <= resetAt) return c.json({ ok: true, stale: true });

  // Idempotent delivery (T-041): a retried job id applies exactly once.
  // The dedupe row is written first, but the apply below runs in a
  // try/catch that DELETES the row on failure — a failed apply never
  // poisons the retry window. Prune window is server time (created_at),
  // so a skewed client ts cannot defeat it.
  const DEDUPE_PRUNE_MS = 30 * 24 * 3600 * 1000;
  const forgetJob = async () => {
    if (!d.jobId) return;
    await c.env.DB.prepare("DELETE FROM learn_events WHERE user_id = ? AND id = ?")
      .bind(userId, d.jobId)
      .run()
      .catch(() => {});
  };
  if (d.jobId) {
    const seen = await c.env.DB.prepare(
      "INSERT OR IGNORE INTO learn_events (user_id, id, created_at) VALUES (?, ?, ?)",
    )
      .bind(userId, d.jobId, Date.now())
      .run();
    if (!seen.meta.changes) return c.json({ ok: true, deduped: true });
    // Opportunistic prune — one cheap delete per accepted event.
    await c.env.DB.prepare("DELETE FROM learn_events WHERE user_id = ? AND created_at < ?")
      .bind(userId, Date.now() - DEDUPE_PRUNE_MS)
      .run();
  }

  try {
  const { user } = await ensureUser(c.env.DB, userId);
  const garments = await listGarments(c.env.DB, userId);
  const garmentMap = new Map(garments.map((g) => [g.id, g]));

  const byIds = (ids: string[]) =>
    ids
      .map((id) => garmentMap.get(id))
      .filter((g): g is NonNullable<typeof g> => !!g);

  // Rebuild outfits from stored id-lists. Contract: pickedId is the same
  // "+"-joined garmentId string the client received in the suggestion.
  const offered = d.suggestedIds.map((ids) => ({
    garmentIds: ids,
    score: 0,
    reasons: [],
  }));
  const pickedOutfit = d.pickedId
    ? { garmentIds: d.pickedId.split("+"), score: 0, reasons: [] }
    : null;

  const nextPrefs = updatePreference(
    user.prefs,
    pickedOutfit
      ? {
          // Compare by joined id string: the old object-identity filter
          // (`o !== pickedOutfit`) never matched separate literals, so the
          // picked outfit got both the +1 pick nudge and the −0.35 rejection
          // nudge — learning ran at ~65% of intended (audit §6, T-020 item 6).
          picked: pickedOutfit,
          rejected: offered.filter((o) => o.garmentIds.join("+") !== d.pickedId),
          garments: garmentMap,
          occasion: d.context.occasion,
        }
      : { picked: null, garments: garmentMap, occasion: d.context.occasion },
  );

  // Explore state: update posteriors for offered signatures.
  const sigOf = (ids: string[]) => {
    const items = byIds(ids);
    const colors = items.flatMap((g) => g.attrs.colors);
    const isDress = items.some((g) => g.attrs.slot === "dress");
    return outfitSignature(ids, colors, isDress);
  };
  const offeredSigs = d.suggestedIds.map(sigOf);
  const pickedSig = pickedOutfit ? sigOf(pickedOutfit.garmentIds) : null;
  const nextExplore = updateExploreState(user.exploreState, pickedSig, offeredSigs);

  // Rotation: stamp last_worn_at on the picked garments.
  const batch: D1PreparedStatement[] = [
    c.env.DB
      .prepare("UPDATE users SET prefs = ?, explore_state = ? WHERE id = ?")
      .bind(JSON.stringify(nextPrefs), JSON.stringify(nextExplore), userId),
  ];
  if (pickedOutfit) {
    for (const id of pickedOutfit.garmentIds) {
      batch.push(
        c.env.DB.prepare("UPDATE garments SET last_worn_at = ? WHERE id = ? AND user_id = ?").bind(d.ts, id, userId),
      );
    }
    batch.push(
      c.env.DB
        .prepare("INSERT INTO wear_log (user_id, garment_ids, worn_at, occasion, context, ts) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(userId, JSON.stringify(pickedOutfit.garmentIds), d.ts, d.context.occasion, JSON.stringify(d.context), d.ts),
    );
    // Backfill the suggestion row's picked column.
    batch.push(
      c.env.DB
        .prepare(
          `UPDATE suggestions SET picked = ? WHERE id = (
             SELECT id FROM suggestions WHERE user_id = ? ORDER BY ts DESC LIMIT 1
           )`,
        )
        .bind(JSON.stringify(pickedOutfit.garmentIds), userId),
    );
  }
  await c.env.DB.batch(batch);
  return c.json({ ok: true, n: nextPrefs.n });
  } catch (err) {
    // The apply failed — release the job id so the client's retry
    // re-applies instead of hitting a poisoned dedupe row.
    await forgetJob();
    throw err;
  }
});

// ---------------------------------------------------------------------------
// /v1/prefs/reset — clear the shadow learning store (T-130)
// ---------------------------------------------------------------------------

// Pre-req for ever enabling the dormant /v1/recommend: the local "Reset
// what I've learned" must reach the worker too, or a cloud rec would
// contradict the user's explicit reset. Idempotent and tenant-scoped: the
// UPDATE/DELETE bind userId, and a repeat call just re-clears + advances
// prefs_reset_at (the watermark /v1/learn checks above).
app.post("/v1/prefs/reset", auth, jsonBodyLimit(8 * 1024), async (c) => {
  const userId = c.get("userId");
  if (!rateLimit(`prefs-reset:${userId}`, 5)) return c.json({ error: "rate limited" }, 429);
  const now = Date.now();
  await resetLearningStore(c.env.DB, userId, now);
  return c.json({ ok: true, resetAt: now });
});

// ---------------------------------------------------------------------------
// Tone — per-user, per-day copy (word-bank layer; Gemini rewrites = phase 6)
// ---------------------------------------------------------------------------

app.get("/v1/tone", auth, async (c) => {
  const userId = c.get("userId");
  if (!rateLimit(`tone:${userId}`, 10)) return c.json({ error: "rate limited" }, 429);
  const { user } = await ensureUser(c.env.DB, userId);
  const profile = user.tone ?? { bank: "none" as const, intensity: 0 };
  const day = new Date().toISOString().slice(0, 10);

  const cached = await c.env.DB.prepare("SELECT copy FROM tone_cache WHERE user_id = ? AND day = ?")
    .bind(userId, day)
    .first();
  if (cached?.copy) {
    try {
      return c.json({ day, copy: JSON.parse(cached.copy as string), profile });
    } catch {
      // Corrupt cache row — fall through and recompute.
    }
  }

  const copy: Record<string, string> = {};
  for (const key of Object.keys(BANKS.genz ?? {})) {
    copy[key] = toneText(key, profile, `${userId}:${day}`);
  }
  await c.env.DB
    .prepare(
      "INSERT INTO tone_cache (user_id, day, copy, ts) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, day) DO UPDATE SET copy = excluded.copy",
    )
    .bind(userId, day, JSON.stringify(copy), Date.now())
    .run();
  return c.json({ day, copy, profile });
});

// ---------------------------------------------------------------------------
// /v1/garments/:id/mask-edit — T-168d mask-correction flywheel
// ---------------------------------------------------------------------------
// The freehand editor (T-168) ships each edited cutout's (model prob grid,
// user mask) pair here — masks only, never photo pixels (design constraint:
// the worker stores attributes + embeddings, never photos). Rows feed the
// segmenter retrain (T-088) via ml/scripts/export_mask_edits.py.
//
// Idempotency is the upsert itself: PK (user_id, image_id), so a retried
// pair is a no-op and a re-edit lands as the row's new latest correction.
// No dedupe table (unlike learn_events, where apply-order matters).
app.post("/v1/garments/:id/mask-edit", auth, jsonBodyLimit(1024 * 1024), async (c) => {
  const userId = c.get("userId");
  if (!rateLimit(`mask-edit:${userId}`, 10)) return c.json({ error: "rate limited" }, 429);
  const id = c.req.param("id");
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) return c.json({ error: "bad id" }, 400);
  // Pre-parse guard: two 320² stored-deflate grayscale PNGs ≈ 280 KB base64
  // at most; a declared size past 1 MB is junk, not a mask. Content-Length
  // is advisory (chunked bodies omit it) — the schema's per-blob caps are
  // the fallback.
  const MAX_MASK_EDIT_BODY = 1024 * 1024;
  const declaredLength = Number(c.req.header("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_MASK_EDIT_BODY) {
    return c.json({ error: "mask edit payload too large (max two 320² PNGs)" }, 413);
  }
  const ev = MaskEditEventSchema.safeParse(await c.req.json().catch(() => null));
  if (!ev.success) return c.json({ error: "invalid mask edit" }, 400);
  if (ev.data.imageId !== id) return c.json({ error: "imageId does not match path" }, 400);
  const d = ev.data;
  await c.env.DB.prepare(
    `INSERT INTO mask_edits
       (user_id, image_id, source, prob_b64, mask_b64, n_strokes, edit_ms, ts, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id, image_id) DO UPDATE SET
       source = excluded.source,
       prob_b64 = excluded.prob_b64,
       mask_b64 = excluded.mask_b64,
       n_strokes = excluded.n_strokes,
       edit_ms = excluded.edit_ms,
       ts = excluded.ts,
       updated_at = excluded.updated_at`,
  )
    .bind(userId, id, d.source, d.probB64, d.maskB64, d.nStrokes, d.editMs, d.ts, Date.now())
    .run();
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Photo backup (optional; photos live on-device by default)
// ---------------------------------------------------------------------------

app.post("/v1/photos/:id", auth, jsonBodyLimit(3 * 1024 * 1024), async (c) => {
  const userId = c.get("userId");
  if (!rateLimit(`photos:${userId}`, 10)) return c.json({ error: "rate limited" }, 429);
  const id = c.req.param("id");
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) return c.json({ error: "bad id" }, 400);
  // R2 is disabled by design (photos stay on-device) — short-circuit before
  // parsing the body so the dormant route cannot burn CPU on large payloads.
  if (!c.env.PHOTOS) {
    return c.json({ error: "photo storage is not configured (R2 disabled)" }, 503);
  }
  const MAX_PHOTO_URI = 2 * 1024 * 1024;
  const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
  const body = await c.req.json().catch(() => null);
  if (typeof body?.data !== "string" || !body.data.startsWith("data:image/")) {
    return c.json({ error: "expected data URI in body.data" }, 400);
  }
  if (body.data.length > MAX_PHOTO_URI) {
    return c.json({ error: "photo payload too large (max 2 MB data URI)" }, 413);
  }
  // T-373: strict raster data URI only (jpeg/png/webp base64 — no SVG/HTML
  // behind an image/* prefix) and decode to bytes before R2 (previously the
  // base64 text itself was stored under an image/jpeg content type).
  const m = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(body.data);
  const b64 = m?.[2] ?? "";
  if (!m || b64.length % 4 !== 0) return c.json({ error: "bad data URI" }, 400);
  const mime = m[1] === "jpg" ? "jpeg" : m[1]!;
  let bytes: Uint8Array;
  try {
    const bin = atob(b64);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } catch {
    return c.json({ error: "bad data URI" }, 400);
  }
  if (bytes.length === 0) return c.json({ error: "bad data URI" }, 400);
  if (bytes.length > MAX_PHOTO_BYTES) {
    return c.json({ error: "photo payload too large (max 2 MB data URI)" }, 413);
  }
  const ext = mime === "jpeg" ? "jpg" : mime;
  const key = `${userId}/${id}.${ext}`;
  await c.env.PHOTOS.put(key, bytes, { httpMetadata: { contentType: `image/${mime}` } });
  return c.json({ ok: true, key });
});

export default app;
export type { Bindings, UserRow, SignatureState };
export { emptyPreference, mapGarment };
