/**
 * T-168d: flywheel packing — the two 320² grids the freehand editor
 * produces become the two 8-bit grayscale PNGs (base64) the mask-edit sync
 * job carries. Masks only, never photo pixels (plan §7).
 *
 * - prob: u2netp's per-image min-max normalized confidence map (Float32 0..1)
 *   quantized to 256 levels — the retrain (T-088) uses it as soft
 *   supervision; 256 levels is far finer than the 0.35–0.65 edge band that
 *   the editor itself consumes.
 * - user mask: the binary edit grid (0/1) stored as 0/255 grayscale.
 *
 * Both are packed on the model's own 320×320 grid — no resampling, so the
 * harvested (model-output, human-correction) pairs align pixel-for-pixel.
 * Pure JS, no native deps (the PNG path is the stored-deflate encoder in
 * ./png — same contract as the cutout path, standard-decodable on the ML
 * side).
 */
import { MASK_EDITOR_SIZE, bytesToBase64 } from "@styleme/engine";
import { encodePngGray } from "./png";

const SIZE = MASK_EDITOR_SIZE;
const PLANE = SIZE * SIZE;

function base64Of(png: Uint8Array): string {
  return bytesToBase64(png);
}

/**
 * Pack the u2netp probability grid (320², values 0..1) as an 8-bit
 * grayscale PNG, base64. Quantization is round-to-nearest — the grid is
 * already min-max normalized per image (segment.ts), so 0 and 255 are
 * meaningful, not arbitrary.
 */
export function packProbPngB64(prob: Float32Array): string {
  if (prob.length !== PLANE) {
    throw new Error(`prob grid is ${prob.length} cells, expected ${PLANE} (${SIZE}x${SIZE})`);
  }
  const gray = new Uint8Array(PLANE);
  for (let i = 0; i < PLANE; i++) {
    const v = prob[i] ?? 0;
    const q = v < 0 ? 0 : v > 1 ? 1 : v; // clamp: the map is 0..1 by construction
    gray[i] = Math.round(q * 255);
  }
  return base64Of(encodePngGray(gray, SIZE, SIZE));
}

/**
 * Pack the user-edited binary mask grid (320², 0/1) as an 8-bit grayscale
 * PNG (0/255), base64. Non-0 values count as kept — the grid is written
 * 0/1 by the engine, but be lenient on the input, strict on the bytes.
 */
export function packMaskPngB64(mask: Uint8Array): string {
  if (mask.length !== PLANE) {
    throw new Error(`mask grid is ${mask.length} cells, expected ${PLANE} (${SIZE}x${SIZE})`);
  }
  const gray = new Uint8Array(PLANE);
  for (let i = 0; i < PLANE; i++) {
    gray[i] = (mask[i] ?? 0) === 0 ? 0 : 255;
  }
  return base64Of(encodePngGray(gray, SIZE, SIZE));
}
