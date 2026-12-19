/**
 * T-151 (D13) — pattern scale/boldness from a 64×64 grayscale crop.
 *
 * Print SIZE read before print identity: a fine pinstripe or micro-floral
 * scatters high spatial frequencies, a bold check or large floral lives in
 * the low frequencies. Classical CV only — no training, no model file:
 *
 *   - 2D FFT (radix-2, 64×64) → energy-weighted mean radial frequency
 *     (`dominantFreq`, cycles/pixel). Small prints ≈ 0.20–0.30, large ≈ 0.08–0.12.
 *   - Sobel gradient magnitude mean (`edgeDensity`). Fine prints are busy.
 *   - score = 1 − (0.65·freqScore + 0.35·edgeScore) → 0 = fine/subtle,
 *     1 = bold/large. A flat/solid crop (no edges) scores 0 (quiet).
 *
 * The score is an optional attr (`attrs.patternScale`); absent = legacy
 * no-op for the engine. `patternRule` consumes it when two+ patterned pieces
 * are in the outfit.
 */

const N = 64;
const SIZE = N * N;

export interface PatternScaleResult {
  /** 0 = fine/subtle print, 1 = bold/large print. */
  score: number;
  /** Energy-weighted mean radial spatial frequency (cycles/pixel). */
  dominantFreq: number;
  /** Mean Sobel gradient magnitude on the 0..1 grayscale crop. */
  edgeDensity: number;
}

export type PatternScaleBand = "small" | "medium" | "large";

/** Band thresholds shared with the engine consumer (bold = large). */
export const PATTERN_SCALE_SMALL_MAX = 0.33;
export const PATTERN_SCALE_LARGE_MIN = 0.66;

export function patternScaleBand(score: number): PatternScaleBand {
  if (score < PATTERN_SCALE_SMALL_MAX) return "small";
  if (score < PATTERN_SCALE_LARGE_MIN) return "medium";
  return "large";
}

/** In-place radix-2 Cooley-Tukey FFT (length must be a power of two). */
function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i]!;
      re[i] = re[j]!;
      re[j] = tr;
      const ti = im[i]!;
      im[i] = im[j]!;
      im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k]!;
        const ui = im[i + k]!;
        const vr = re[i + k + len / 2]! * cr - im[i + k + len / 2]! * ci;
        const vi = re[i + k + len / 2]! * ci + im[i + k + len / 2]! * cr;
        re[i + k] = ur + vr;
        im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr;
        im[i + k + len / 2] = ui - vi;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
}

const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));

/**
 * Compute the pattern-scale read from a 64×64 grayscale crop (values 0..1).
 * Returns a neutral result for malformed input rather than throwing.
 */
export function patternScaleFromGray(gray: ArrayLike<number>): PatternScaleResult {
  if (gray.length !== SIZE) return { score: 0, dominantFreq: 0, edgeDensity: 0 };
  let mean = 0;
  for (let i = 0; i < SIZE; i++) mean += gray[i] ?? 0;
  mean /= SIZE;

  const re = new Float64Array(SIZE);
  const im = new Float64Array(SIZE);
  for (let i = 0; i < SIZE; i++) re[i] = (gray[i] ?? 0) - mean;
  const rowR = new Float64Array(N);
  const rowI = new Float64Array(N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      rowR[x] = re[y * N + x]!;
      rowI[x] = 0;
    }
    fft(rowR, rowI);
    for (let x = 0; x < N; x++) {
      re[y * N + x] = rowR[x]!;
      im[y * N + x] = rowI[x]!;
    }
  }
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) {
      rowR[y] = re[y * N + x]!;
      rowI[y] = im[y * N + x]!;
    }
    fft(rowR, rowI);
    for (let y = 0; y < N; y++) {
      re[y * N + x] = rowR[y]!;
      im[y * N + x] = rowI[y]!;
    }
  }
  let total = 0;
  let freqSum = 0;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (x === 0 && y === 0) continue;
      const fx = Math.min(x, N - x) / N;
      const fy = Math.min(y, N - y) / N;
      const f = Math.hypot(fx, fy);
      const m2 = re[y * N + x]! ** 2 + im[y * N + x]! ** 2;
      total += m2;
      freqSum += m2 * f;
    }
  }
  const dominantFreq = total > 1e-9 ? freqSum / total : 0;

  let edge = 0;
  let count = 0;
  for (let y = 1; y < N - 1; y++) {
    for (let x = 1; x < N - 1; x++) {
      const gx = (gray[y * N + x + 1] ?? 0) - (gray[y * N + x - 1] ?? 0);
      const gy = (gray[(y + 1) * N + x] ?? 0) - (gray[(y - 1) * N + x] ?? 0);
      edge += Math.hypot(gx, gy) / 2;
      count++;
    }
  }
  const edgeDensity = count > 0 ? edge / count : 0;

  // Calibrated on synthetic checks/stripes (see tests/pattern-scale.test.ts):
  // 4px cells ≈ 0.14, 8px ≈ 0.49, 16px ≈ 0.74–0.76.
  const freqScore = clamp01((dominantFreq - 0.04) / (0.22 - 0.04));
  const edgeScore = clamp01(edgeDensity / 0.5);
  const smallness = 0.65 * freqScore + 0.35 * edgeScore;
  const score = edgeDensity < 0.01 ? 0 : clamp01(1 - smallness);
  return { score, dominantFreq, edgeDensity };
}
