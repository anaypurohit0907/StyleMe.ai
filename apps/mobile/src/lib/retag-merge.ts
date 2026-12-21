import type { GarmentAttrs } from "@styleme/schema";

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
