/**
 * D1-backed rate limiting for the unauthenticated auth surface.
 *
 * The in-memory buckets (index.ts) protect warm isolates for free, but at
 * low traffic most requests land on cold isolates — memory limits never
 * accumulate (probe 2026-12-16: 11 auth calls, 0×429). This counter lives
 * in D1 so the limit holds across isolates. Authed routes stay memory-only:
 * their callers are known users, and a D1 roundtrip per request costs more
 * than the exposure.
 */
export interface D1RateRow {
  window_start: number;
  n: number;
}

/**
 * Fixed-window limiter backed by the `rate_limit` table. One upsert per
 * call, no read-before-write; returns true when the request is allowed.
 */
export async function d1RateLimit(
  db: D1Database,
  key: string,
  maxPerWindow: number,
  nowMs: number,
  windowMs = 60_000,
): Promise<boolean> {
  const windowStart = Math.floor(nowMs / windowMs) * windowMs;
  const res = (await db
    .prepare(
      `INSERT INTO rate_limit (key, window_start, n)
       VALUES (?, ?, 1)
       ON CONFLICT(key) DO UPDATE SET
         n = CASE WHEN rate_limit.window_start < ? THEN 1 ELSE rate_limit.n + 1 END,
         window_start = CASE WHEN rate_limit.window_start < ? THEN ? ELSE rate_limit.window_start END
       RETURNING n`,
    )
    .bind(key, windowStart, windowStart, windowStart, windowStart)
    .first()) as D1RateRow | null;
  return !!res && res.n <= maxPerWindow;
}
