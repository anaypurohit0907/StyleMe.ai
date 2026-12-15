-- 0005_rate_limit_buckets.sql — D1-backed auth rate limiting
--
-- Why: the in-memory RATE_BUCKETS (T-020) never fire at cold-start traffic —
-- Cloudflare serves near-zero-traffic routes from fresh isolates, so each
-- request sees an empty bucket (live-probed 2026-12-16: 11 auth calls from
-- one IP, zero 429s). A tiny counters table makes the unauthenticated auth
-- surface rate-limitable across isolates; authed routes stay isolate-local.

CREATE TABLE IF NOT EXISTS rate_limit (
  key          TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  n            INTEGER NOT NULL
);
