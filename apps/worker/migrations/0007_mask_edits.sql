-- 0007_mask_edits.sql — T-168d mask-correction flywheel
--
-- Each row is a (model-output, human-correction) pair for the
-- fashion-specific segmenter retrain (T-088): the u2netp 320x320
-- probability grid and the user's edited 320x320 mask, both 8-bit
-- grayscale PNGs (base64, stored-deflate) on the model's own grid —
-- pixel-aligned by construction, no resampling to reconcile.
--
-- Privacy: masks + ids only. Never photo pixels (design constraint:
-- the worker stores attributes + embeddings, never photos); originals
-- stay in the phone's local store.
--
-- Idempotency: PK (user_id, image_id) + upsert delivery. Unlike
-- learn_events (where apply order matters and a dedupe table gates the
-- apply), a mask edit's "apply" IS the upsert — a retried pair is a
-- no-op, and a re-edit of the same garment simply lands as its row's
-- new latest correction. No separate dedupe table needed.

CREATE TABLE IF NOT EXISTS mask_edits (
  user_id    TEXT NOT NULL,
  image_id   TEXT NOT NULL,
  source     TEXT NOT NULL,
  prob_b64   TEXT NOT NULL,
  mask_b64   TEXT NOT NULL,
  n_strokes  INTEGER NOT NULL,
  edit_ms    INTEGER NOT NULL,
  ts         INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, image_id)
);
