/**
 * T-148 D8 — coverage/length perception proxy.
 *
 * Derived from the on-device silhouette profile (T-115 mask primitive):
 * bbox aspect (h/w) per slot gives a cropped/regular/long band, and the
 * optional mask-area fraction of the frame (`coverage`) gives a coverage
 * signal. Legacy items without `silhouette` return null = engine no-op.
 */
import type { GarmentAttrs } from "@styleme/schema";

export type LengthBand = "cropped" | "regular" | "long";

export interface CoverageLengthRead {
  band: LengthBand;
  /** Mask area fraction of the frame when captured (T-148), else null. */
  frameCoverage: number | null;
}

/** Aspect thresholds by slot (mask bbox h/w). */
function bandForSlot(slot: GarmentAttrs["slot"], aspect: number): LengthBand | null {
  if (slot === "shoes" || slot === "accessory") return null;
  const [longAt, croppedAt] =
    slot === "top"
      ? [1.7, 1.05]
      : slot === "outerwear"
        ? [2.0, 1.2]
        : [2.1, 1.2]; // bottom / dress
  if (aspect >= longAt) return "long";
  if (aspect <= croppedAt) return "cropped";
  return "regular";
}

/**
 * Coverage/length read from a garment's silhouette profile, or null when the
 * garment has no usable silhouette (legacy T-115 items / pre-T-115 captures).
 */
export function coverageLength(attrs: GarmentAttrs): CoverageLengthRead | null {
  const sil = attrs.silhouette;
  if (!sil || !Number.isFinite(sil.aspect) || sil.aspect <= 0) return null;
  const band = bandForSlot(attrs.slot, sil.aspect);
  if (!band) return null;
  return {
    band,
    frameCoverage: sil.coverage !== undefined ? sil.coverage : null,
  };
}
