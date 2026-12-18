-- T-130: shadow learning store reset watermark.
-- prefs_reset_at = server time of the latest /v1/prefs/reset for the user.
-- /v1/learn drops events whose client ts <= prefs_reset_at, so a
-- pre-reset learn event delivered late (offline queue retry after the
-- reset landed) can never resurrect learning the user asked to forget.
ALTER TABLE users ADD COLUMN prefs_reset_at INTEGER NOT NULL DEFAULT 0;
