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
  const base = preserveDerivedAttrs(freshAttrs, current.attrs);
  // T-190 review (Coco): carry nickname explicitly when the fresh read lacks
  // it (legacy rows may hold a nickname without a nickname correction).
  const withNickname =
    base.nickname === undefined && current.attrs.nickname !== undefined
      ? { ...base, nickname: current.attrs.nickname }
      : base;
  const attrs = applyCorrections(withNickname, current.corrections);
  return { ...current, attrs, ...(embedding ? { embedding } : {}) };
}
