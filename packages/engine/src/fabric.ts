/**
 * T-107: fine-fabric classification from raw garment pixels.
 *
 * Pure-TS classical texture features (GLCM co-occurrence + HSV moments) +
 * multinomial logistic weights exported from
 * ml/experiments/train_fabric_glcm_export.py (held-out mean OvR AUC in the
 * weights header). No ONNX runtime, no model files — 27 features + a
 * (classes x 27) weight matrix, the pair-head-weights pattern.
 *
 * PARITY CONTRACT with the training pipeline (v2 spec,
 * ml/experiments/fabric_glcm_eval.py):
 *   1. composite: alpha < 128 -> white (flat-lay semantics); opaque -> RGB.
 *   2. area-average box resize (pixel-center coverage), 128px gray / 64px RGB.
 *   3. gray = (19595R + 38470G + 7471B + 32768) / 65536, floor, >>5, clip 7
 *      (8-level quantization of the ITU-R 601-2 integer luma).
 *   4. GLCM: offsets (row = round(sin a * d), col = round(cos a * d)),
 *      d in {1,2,4}, a in {0,45,90,135}°, symmetric + normalized;
 *      props contrast/dissimilarity/homogeneity/ASM/energy/correlation,
 *      each reduced to (min, mean, max) over the 12 slices.
 *      correlation division-by-zero guard: 0 (not NaN).
 *   5. HSV: standard max/min formula (hue°/360, s = d/max, v = max),
 *      moments mean/std/E[(x-u)^3] per channel at 64px.
 *   6. standardize with exported scaler, logits = W x + b, softmax.
 *
 * Any change here must be mirrored in the python feature module and
 * re-exported — the weights and this extractor are one artifact.
 */

import { FABRIC_SPEC } from "./fabric-glcm-weights";

export type FabricClass = (typeof FABRIC_SPEC.classes)[number];

export interface FabricRead {
  class: FabricClass;
  confidence: number;
}

const GLCM_ANGLES = [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4] as const;
const GLCM_DISTANCES = [1, 2, 4] as const;
const PROPS = [
  "contrast",
  "dissimilarity",
  "homogeneity",
  "ASM",
  "energy",
  "correlation",
] as const;

/** RGBA (4 bytes/px) -> composited-RGB float triplets at area-average dw x dh. */
function boxResize(rgba: Uint8Array, w: number, h: number, dw: number, dh: number): Float64Array {
  // Composite over white first (v2 step 1): transparent -> 255,255,255.
  const comp = new Float64Array(w * h * 3);
  for (let p = 0; p < w * h; p++) {
    const o = p * 4;
    const opq = rgba[o + 3]! >= 128;
    comp[p * 3] = opq ? rgba[o]! : 255;
    comp[p * 3 + 1] = opq ? rgba[o + 1]! : 255;
    comp[p * 3 + 2] = opq ? rgba[o + 2]! : 255;
  }
  const out = new Float64Array(dw * dh * 3);
  for (let dy = 0; dy < dh; dy++) {
    const cy = (dy + 0.5) * (h / dh);
    const y0 = Math.max(0, Math.floor(cy - h / (2 * dh)));
    const y1 = Math.min(h, Math.ceil(cy + h / (2 * dh)));
    for (let dx = 0; dx < dw; dx++) {
      const cx = (dx + 0.5) * (w / dw);
      const x0 = Math.max(0, Math.floor(cx - w / (2 * dw)));
      const x1 = Math.min(w, Math.ceil(cx + w / (2 * dw)));
      let r = 0,
        g = 0,
        b = 0,
        n = 0;
      for (let y = y0; y < y1; y++) {
        let p = (y * w + x0) * 3;
        for (let x = x0; x < x1; x++, p += 3) {
          r += comp[p]!;
          g += comp[p + 1]!;
          b += comp[p + 2]!;
          n++;
        }
      }
      const o = (dy * dw + dx) * 3;
      out[o] = r / n;
      out[o + 1] = g / n;
      out[o + 2] = b / n;
    }
  }
  return out;
}

/** 8-level quantized luma at 128px (v2 steps 2-3). */
function grayLevels(rgba: Uint8Array, w: number, h: number): Uint8Array {
  const px = boxResize(rgba, w, h, 128, 128);
  const out = new Uint8Array(128 * 128);
  for (let p = 0; p < 128 * 128; p++) {
    const o = p * 3;
    const L = Math.floor((19595 * px[o]! + 38470 * px[o + 1]! + 7471 * px[o + 2]! + 32768) / 65536);
    const lv = Math.min(7, Math.floor(Math.max(0, Math.min(255, L)) / 32));
    out[p] = lv;
  }
  return out;
}

/** 8x8 symmetric normalized co-occurrence matrix, skimage offset convention. */
function glcmMatrix(g: Uint8Array, distance: number, angle: number): Float64Array {
  const offR = Math.round(Math.sin(angle) * distance);
  const offC = Math.round(Math.cos(angle) * distance);
  const W = 128;
  const r0 = Math.max(0, -offR);
  const r1 = Math.min(128, 128 - offR);
  const c0 = Math.max(0, -offC);
  const c1 = Math.min(W, W - offC);
  const counts = new Float64Array(64);
  for (let r = r0; r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      const i = g[r * W + c]!;
      const j = g[(r + offR) * W + (c + offC)]!;
      counts[i * 8 + j]! += 1;
    }
  }
  const P = new Float64Array(64);
  let sum = 0;
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      const v = counts[i * 8 + j]! + counts[j * 8 + i]!;
      P[i * 8 + j] = v;
      sum += v;
    }
  }
  if (sum > 0) for (let k = 0; k < 64; k++) P[k] = P[k]! / sum;
  return P;
}

function glcmProps(P: Float64Array): { [K in (typeof PROPS)[number]]: number } {
  let contrast = 0,
    dissim = 0,
    homogeneity = 0,
    asm = 0;
  let pxSumI = 0,
    pxSumJ = 0;
  const px = new Float64Array(8),
    py = new Float64Array(8);
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      const p = P[i * 8 + j]!;
      const d = i - j;
      const ad = Math.abs(d);
      contrast += p * d * d;
      dissim += p * ad;
      homogeneity += p / (1 + d * d);
      asm += p * p;
      px[i] = px[i]! + p;
      py[j] = py[j]! + p;
    }
  }
  for (let i = 0; i < 8; i++) {
    pxSumI += px[i]! * i;
    pxSumJ += py[i]! * i;
  }
  let sigI = 0,
    sigJ = 0;
  for (let i = 0; i < 8; i++) {
    sigI += px[i]! * (i - pxSumI) * (i - pxSumI);
    sigJ += py[i]! * (i - pxSumJ) * (i - pxSumJ);
  }
  sigI = Math.sqrt(sigI);
  sigJ = Math.sqrt(sigJ);
  let cov = 0;
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) cov += P[i * 8 + j]! * (i - pxSumI) * (j - pxSumJ);
  const denom = sigI * sigJ;
  return {
    contrast,
    dissimilarity: dissim,
    homogeneity,
    ASM: asm,
    energy: Math.sqrt(Math.max(asm, 0)),
    correlation: denom > 0 ? cov / denom : 0,
  };
}

/** Standard max/min HSV (hue deg/360, s = d/max, v = max) — mirrors rgbToHsv
 * in apps/mobile/src/lib/onnx-tagger.ts. */
function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const d = mx - mn;
  let h = 0;
  if (d > 0) {
    if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (mx === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return [h / 360, mx === 0 ? 0 : d / mx, mx];
}

/** v2 27-dim feature vector from RGBA pixels. */
export function fabricFeatures(rgba: Uint8Array, w: number, h: number): number[] {
  if (w < 4 || h < 4) throw new Error("fabric: crop too small");
  const g = grayLevels(rgba, w, h);
  const perProp: { [K in (typeof PROPS)[number]]: number[] } = {
    contrast: [],
    dissimilarity: [],
    homogeneity: [],
    ASM: [],
    energy: [],
    correlation: [],
  };
  for (const d of GLCM_DISTANCES) {
    for (const a of GLCM_ANGLES) {
      const props = glcmProps(glcmMatrix(g, d, a));
      for (const p of PROPS) perProp[p].push(props[p]);
    }
  }
  const feats: number[] = [];
  for (const p of PROPS) {
    const v = perProp[p];
    feats.push(Math.min(...v), v.reduce((s, x) => s + x, 0) / v.length, Math.max(...v));
  }

  const hsvPx = boxResize(rgba, w, h, 64, 64);
  for (let ch = 0; ch < 3; ch++) {
    const c: number[] = [];
    for (let p = 0; p < 64 * 64; p++) {
      const o = p * 3;
      const [hh, ss, vv] = rgbToHsv(hsvPx[o]! / 255, hsvPx[o + 1]! / 255, hsvPx[o + 2]! / 255);
      c.push(ch === 0 ? hh : ch === 1 ? ss : vv);
    }
    const mu = c.reduce((s, x) => s + x, 0) / c.length;
    let m2 = 0,
      m3 = 0;
    for (const x of c) {
      const dd = x - mu;
      m2 += dd * dd;
      m3 += dd * dd * dd;
    }
    feats.push(mu, Math.sqrt(m2 / c.length), m3 / c.length);
  }
  return feats;
}

export interface DenimRead {
  wash: "dark" | "medium" | "light";
}

/**
 * Denim wash read (T-153 D15, v2 wash-only after real-crop validation).
 * Call ONLY on crops the fabric head classified as denim. Median V over
 * garment pixels — indigo lightens as it washes out. Real-crop validation
 * (ml/artifacts/denim_validate_masked.csv, 937 Polyvore denim crops):
 * background exclusion is REQUIRED — flat-lay composites are white-backed
 * and inflate the median (dark-labeled misread 65%→9% light once
 * near-white pixels are masked). Bands: dark < 0.35, medium < 0.62, light
 * above; validated light-precision 86%, dark-recall 62% (92% not-light).
 * DISTRESS (Sobel edge density) was cut: ripped-vs-clean AUC 0.649 masked
 * with overlapping distributions — synthetic checkerboard calibration did
 * not transfer to studio flat-lays (the T-151 lesson, caught by the
 * review hold). Returns null on unusable crops.
 */
export function denimRead(rgba: Uint8Array, w: number, h: number): DenimRead | null {
  if (w < 8 || h < 8) return null;

  const vs: number[] = [];
  for (let p = 0; p < w * h; p++) {
    const o = p * 4;
    if (rgba[o + 3]! === 0) continue; // outside mask (PNG cutouts)
    const r = rgba[o]!;
    const g = rgba[o + 1]!;
    const b = rgba[o + 2]!;
    // Background exclusion (validated): flat-lay composites and full-frame
    // fallbacks carry near-white backing that inflates the median.
    if (r > 235 && g > 235 && b > 235) continue;
    const [, , v] = rgbToHsv(r / 255, g / 255, b / 255);
    vs.push(v);
  }
  if (vs.length < 32) return null;
  vs.sort((a, b) => a - b);
  const medianV = vs[Math.floor(vs.length / 2)]!;
  const wash: DenimRead["wash"] = medianV < 0.35 ? "dark" : medianV < 0.62 ? "medium" : "light";
  return { wash };
}

/**
 * Classify fabric from garment RGBA pixels. Returns null when the crop is
 * unusable; "__none__" + low confidence when no strong fabric read exists.
 * Auto-label consumers should apply a confidence floor (task-file policy).
 */
export function classifyFabric(rgba: Uint8Array, w: number, h: number): FabricRead | null {
  if (w < 4 || h < 4) return null;
  const feats = fabricFeatures(rgba, w, h);
  const n = FABRIC_SPEC.featureCount;
  if (feats.length !== n) throw new Error(`fabric: feature count ${feats.length} != ${n}`);
  const logits: number[] = [];
  for (let c = 0; c < FABRIC_SPEC.classes.length; c++) {
    let z = FABRIC_SPEC.intercept[c]!;
    const row = FABRIC_SPEC.coef[c]!;
    for (let k = 0; k < n; k++) {
      z += row[k]! * ((feats[k]! - FABRIC_SPEC.scalerMean[k]!) / FABRIC_SPEC.scalerScale[k]!);
    }
    logits.push(z);
  }
  const mx = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(l - mx));
  const sum = exps.reduce((s, x) => s + x, 0);
  let best = 0,
    bestP = 0;
  for (let c = 0; c < exps.length; c++) {
    const p = exps[c]! / sum;
    if (p > bestP) {
      bestP = p;
      best = c;
    }
  }
  return { class: FABRIC_SPEC.classes[best]!, confidence: bestP };
}
