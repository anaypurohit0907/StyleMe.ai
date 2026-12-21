import type { Garment, GarmentAttrs } from "@styleme/schema";
import { applyCorrections } from "@styleme/schema/corrections";

/**
 * T-182: tagger.tag() does not compute segmentation-derived fields, so a
 * re-read must carry forward the item's existing silhouette (T-115/T-148)
 * and statement (T-150) when the fresh read lacks them. Pure helper so the
 * preservation contract is unit-testable outside the Expo runtime.
 */
export function preserveDerivedAttrs(fresh: GarmentAttrs, old: GarmentAttrs): GarmentAttrs {
  return {
    ...fresh,
    ...(fresh.silhouette === undefined && old.silhouette !== undefined
      ? { silhouette: old.silhouette }
      : {}),
    ...(fresh.statement === undefined && old.statement !== undefined
      ? { statement: old.statement }
      : {}),
  };
}

/**
 * T-190: merge a fresh model read into the CURRENT row (re-read after the slow
 * tag), never the stale launch snapshot — preserves foreground-owned fields
 * (status, lastWornAt, corrections, photoRef/originalRef, addedAt, nickname)
 * and re-applies the latest user corrections; deleted rows are skipped by the
 * caller (getGarment null) so backfill never resurrects them.
 */
export function mergeRetag(
  current: Garment,
  freshAttrs: GarmentAttrs,
  embedding: string | undefined,
): Garment {
  const attrs = applyCorrections(preserveDerivedAttrs(freshAttrs, current.attrs), current.corrections);
  return { ...current, attrs, ...(embedding ? { embedding } : {}) };
}
