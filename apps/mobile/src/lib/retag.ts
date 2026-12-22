/**
 * T-175: re-read / backfill existing wardrobe items.
 *
 * The Dec-21 perception fixes (T-161 raw 0..1 input, T-169 embedding
 * persistence, T-171 plural prompt keys, T-160/T-095 heads) only reach
 * items captured AFTER them. Pre-fix rows keep NULL embeddings and stale
 * slot/formality/pattern/fit — the pair strip, style register and coherence
 * stay silent on every existing wardrobe. photoRef (the garment cutout) is
 * still on device, so a re-tag is fully offline.
 *
 * Guardrails (task mandate):
 *  - failure keeps the old attrs verbatim — a bad re-read never blanks a row;
 *  - user corrections are re-applied to the fresh read (T-008/T-135/T-173
 *    semantics) and the corrections array itself is never modified;
 *  - `retired` items are never touched by the background backfill;
 *  - the embedding is captured from the tagger immediately after the read
 *    (any later tag() call would clear lastEmbedding).
 */
import type { Garment, GarmentAttrs } from "@styleme/schema";
import { getTaggerHealth, getVisionTagger, type VisionTagger } from "./vision";
import { getGarment, listGarments, upsertGarment } from "./db";
import { log, logWarn } from "./pipeline-log";
import { mergeRetag } from "./retag-merge";

export interface RetagResult {
  ok: boolean;
  /** True when the persisted attrs/embedding actually changed. */
  changed: boolean;
  error?: string;
}

/** T-234: persistent re-reads must never replace real model tags with mock
 * placeholder tags when the ONNX tagger is degraded (T-207). Expo Go's mock
 * tagger (name === "mock") is the intended tagger there and stays ungated. */
function taggerDegraded(): boolean {
  const health = getTaggerHealth();
  return health.degraded && health.name !== "mock";
}

/** Re-read one garment's photo and refresh its attrs + embedding.
 * Returns the result without throwing — callers surface busy/error state. */
export async function retagGarment(g: Garment): Promise<RetagResult> {
  if (!g.photoRef) return { ok: false, changed: false, error: "no photo on device" };
  if (taggerDegraded()) {
    logWarn("retag", `re-read ${g.id} skipped: tagger degraded (placeholder fallback active)`);
    return { ok: false, changed: false, error: "tagger degraded" };
  }
  const tagger = getVisionTagger();
  try {
    // tagWithConfidence is optional on the interface (T-072 camera gate) —
    // the Expo Go mock tagger only implements tag(); fall back to it and
    // proceed without an embedding (legacy rows already have none).
    let freshAttrs: GarmentAttrs;
    if (typeof tagger.tagWithConfidence === "function") {
      freshAttrs = (await tagger.tagWithConfidence(g.photoRef)).attrs;
    } else {
      freshAttrs = await tagger.tag(g.photoRef);
    }
    // Capture before anything else can tag() and clear it.
    const embedding = (tagger as { lastEmbedding?: string }).lastEmbedding;
    // T-189/T-190: the slow ONNX tag can outlive user actions — re-read the
    // CURRENT row before upserting so a delete is never resurrected, a
    // re-captured photo is skipped (fresh read came from the old photo), and
    // concurrent edits/status/rename/wear survive. mergeRetag keeps
    // foreground-owned fields + latest corrections and preserves silhouette/
    // statement (T-182).
    const current = await getGarment(g.id);
    if (!current) {
      log("retag", `re-read ${g.id}: item deleted during tag — skipping`);
      return { ok: true, changed: false };
    }
    if (current.photoRef !== g.photoRef) {
      log("retag", `re-read ${g.id}: photo changed during tag — skipping`);
      return { ok: true, changed: false };
    }
    const next = mergeRetag(current, freshAttrs, embedding);
    const attrs = next.attrs;
    const changed =
      JSON.stringify(attrs) !== JSON.stringify(current.attrs) || (embedding ?? null) !== (current.embedding ?? null);
    if (!changed) return { ok: true, changed: false };
    await upsertGarment(next);
    log("retag", `re-read ${g.id}: slot=${attrs.slot} pattern=${attrs.pattern} fit=${attrs.fit} emb=${embedding ? "yes" : "none"}`);
    return { ok: true, changed: true };
  } catch (err) {
    logWarn("retag", `re-read ${g.id} failed: ${String(err)}`);
    return { ok: false, changed: false, error: String(err) };
  }
}

export interface BackfillProgress {
  done: number;
  total: number;
  changed: number;
  failed: number;
}

/**
 * One-time background backfill: re-read every non-retired garment whose
 * embedding is still NULL (i.e. every row saved before T-169, whose attrs
 * also predate T-161/T-171). Resumable by construction — each item
 * upserts independently, so an interrupted pass simply resumes on the next
 * call (rows that gained an embedding drop out of the filter).
 * Offline: the tagger runs entirely on device; no network.
 */
export async function retagStaleGarments(
  onProgress?: (p: BackfillProgress) => void,
  shouldStop?: () => boolean,
): Promise<BackfillProgress> {
  if (taggerDegraded()) {
    logWarn("retag", "backfill skipped: tagger degraded — keeping existing tags until the model loads");
    return { done: 0, total: 0, changed: 0, failed: 0 };
  }
  // T-178: rows without a local photo cannot be re-read — exclude them so
  // every backfill pass doesn't retry/count them as failures.
  const stale = (await listGarments()).filter(
    (g) => g.embedding == null && g.status !== "retired" && !!g.photoRef,
  );
  const p: BackfillProgress = { done: 0, total: stale.length, changed: 0, failed: 0 };
  if (stale.length === 0) return p;
  log("retag", `backfill: ${stale.length} stale item(s)`);
  for (const g of stale) {
    if (shouldStop?.()) break;
    const r = await retagGarment(g);
    if (r.ok) p.changed += r.changed ? 1 : 0;
    else p.failed += 1;
    p.done += 1;
    onProgress?.({ ...p });
  }
  log("retag", `backfill done: changed=${p.changed} failed=${p.failed}/${p.total}`);
  return p;
}

/** Test seam: typed alias so tests can inject a mock tagger. */
export type { VisionTagger };
