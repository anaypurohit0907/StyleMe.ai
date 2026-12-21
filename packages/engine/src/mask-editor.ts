/**
 * Freehand mask editor — pure grid logic (T-168b).
 *
 * The edit grid IS the u2netp model's 320x320 probability grid: strokes and
 * edge-snap math live in the same pixel space the model saw, so there is no
 * resampling between "what the user paints" and "what the model measured".
 * Pure typed-array code, so the same functions run on-device (mobile imports
 * @styleme/engine) and in vitest.
 */

/** Model grid the editor operates on (must match segment.ts SEG_SIZE). */
export const MASK_EDITOR_SIZE = 320;

/**
 * u2netp uncertainty band → edge candidates (T-168 plan §4). The prob map is
 * per-image min-max normalized, so the band is relative to the image.
 */
export const SNAP_BAND_LOW = 0.35;
export const SNAP_BAND_HIGH = 0.65;

/**
 * Sobel magnitude threshold (min-max normalized map). Calibrated by the
 * T-168b spike in tests/mask-editor.test.ts: pinned above the 99th
 * percentile of quantization-noise Sobel response (no false edges in flat
 * regions) and below the response of a real 6px transition.
 */
export const SOBEL_TAU_DEFAULT = 0.03;

/**
 * Magnetic pull radius, grid px. Plan's 6 px on the original 512² edit grid,
 * converted to the 320² grid: 6 * 320/512 ≈ 3.75 → 4.
 */
export const SNAP_RADIUS = 4;

/** Undo snapshot cap (plan §5: 25 × 100 KB ≈ 2.5 MB). */
export const UNDO_CAP = 25;

/** Brush presets: radius in grid px at zoom 1× (the UI divides by zoom). */
export const BRUSH_S = 4;
export const BRUSH_M = 8;
export const BRUSH_L = 16;

/** 1 = paint garment (add), 0 = remove (erase). */
export type MaskPolarity = 1 | 0;

export interface SnapPoint {
  x: number;
  y: number;
}

/**
 * Stamp a round brush along the segment (x0,y0) → (x1,y1).
 *
 * @param grid   row-major square mask (size²), mutated in place
 * @param x0,y0  previous point (grid coordinates, float)
 * @param x1,y1  current point (grid coordinates, float)
 * @param radius brush radius in grid px (minimum 1 cell)
 * @param value  1 = add, 0 = erase
 * @returns number of cells whose value actually changed (0 = no-op stroke)
 */
export function stampStroke(
  grid: Uint8Array,
  size: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  radius: number,
  value: MaskPolarity,
): number {
  const r = Math.max(1, Math.round(radius));
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  // Step so discs overlap — gaps would leave dotted strokes.
  const steps = Math.max(1, Math.ceil(dist / Math.max(1, r * 0.5)));
  let changed = 0;
  for (let s = 0; s <= steps; s++) {
    changed += stampDisc(grid, size, x0 + (dx * s) / steps, y0 + (dy * s) / steps, r, value);
  }
  return changed;
}

function stampDisc(
  grid: Uint8Array,
  size: number,
  cx: number,
  cy: number,
  r: number,
  value: MaskPolarity,
): number {
  const xi = Math.round(cx);
  const yi = Math.round(cy);
  const x0 = Math.max(0, xi - r);
  const x1 = Math.min(size - 1, xi + r);
  const y0 = Math.max(0, yi - r);
  const y1 = Math.min(size - 1, yi + r);
  let changed = 0;
  for (let y = y0; y <= y1; y++) {
    const row = y * size;
    for (let x = x0; x <= x1; x++) {
      const ddx = x - xi;
      const ddy = y - yi;
      if (ddx * ddx + ddy * ddy > r * r) continue;
      const i = row + x;
      if ((grid[i] ?? 0) !== value) {
        grid[i] = value;
        changed++;
      }
    }
  }
  return changed;
}

/**
 * Sobel gradient magnitude of the probability map (border rows/cols stay 0).
 * Scale note: a 1px step (0→1) responds ≈4; a linear ramp responds ≈8·slope
 * (the kernel's ±4 column weights straddle a 2px span), so a 6px 0→1 ramp
 * ≈ 1.33 and a 20px ramp ≈ 0.42 — thresholds in this file are calibrated
 * against that scale (min-max normalized map).
 */
export function sobelMagnitude(prob: Float32Array, size: number): Float32Array {
  const out = new Float32Array(size * size);
  for (let y = 1; y < size - 1; y++) {
    const row = y * size;
    for (let x = 1; x < size - 1; x++) {
      const i = row + x;
      const tl = prob[i - size - 1] ?? 0;
      const tc = prob[i - size] ?? 0;
      const tr = prob[i - size + 1] ?? 0;
      const ml = prob[i - 1] ?? 0;
      const mr = prob[i + 1] ?? 0;
      const bl = prob[i + size - 1] ?? 0;
      const bc = prob[i + size] ?? 0;
      const br = prob[i + size + 1] ?? 0;
      const gx = -tl - 2 * ml - bl + tr + 2 * mr + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      out[i] = Math.hypot(gx, gy);
    }
  }
  return out;
}

export interface EdgeSet {
  /** 1 = edge candidate (band OR strong gradient), on the size² grid. */
  edges: Uint8Array;
  count: number;
}

/**
 * Edge set for magnetic snap: pixels in the 0.35–0.65 probability band OR
 * Sobel magnitude > sobelTau (plan §4). Precomputed once per photo
 * (102k px — milliseconds).
 */
export function buildEdgeSet(prob: Float32Array, size: number, sobelTau: number = SOBEL_TAU_DEFAULT): EdgeSet {
  const total = size * size;
  const mag = sobelMagnitude(prob, size);
  const edges = new Uint8Array(total);
  let count = 0;
  for (let i = 0; i < total; i++) {
    const v = prob[i] ?? 0;
    const inBand = v >= SNAP_BAND_LOW && v <= SNAP_BAND_HIGH;
    if (inBand || (mag[i] ?? 0) > sobelTau) {
      edges[i] = 1;
      count++;
    }
  }
  return { edges, count };
}

export interface SensitivityRow {
  tau: number;
  /** pixels in the 0.35–0.65 band (tau-independent). */
  bandCount: number;
  /** pixels with Sobel magnitude > tau. */
  sobelCount: number;
  /** union (band OR sobel) — what the snap layer would actually use. */
  totalCount: number;
}

/**
 * τ calibration spike helper (plan §9 risk 5): edge-set size across a τ
 * sweep on one map. Monotonic in τ; the shipped SOBEL_TAU_DEFAULT is pinned
 * against synthetic maps in tests/mask-editor.test.ts.
 */
export function edgeSensitivity(
  prob: Float32Array,
  size: number,
  taus: number[],
): SensitivityRow[] {
  const total = size * size;
  const mag = sobelMagnitude(prob, size);
  const band = new Uint8Array(total);
  let bandCount = 0;
  for (let i = 0; i < total; i++) {
    const v = prob[i] ?? 0;
    if (v >= SNAP_BAND_LOW && v <= SNAP_BAND_HIGH) {
      band[i] = 1;
      bandCount++;
    }
  }
  return taus.map((tau) => {
    let sobelCount = 0;
    let totalCount = 0;
    for (let i = 0; i < total; i++) {
      const strong = (mag[i] ?? 0) > tau;
      if (strong) sobelCount++;
      if (strong || band[i] === 1) totalCount++;
    }
    return { tau, bandCount, sobelCount, totalCount };
  });
}

export interface BoundaryFidelity {
  /** Edge-set pixels within `tolerance` px of the ground-truth boundary /
   * all edge-set pixels — does the snap rarely pull to a spurious edge? */
  precision: number;
  /** Ground-truth boundary pixels within `tolerance` px of the edge set /
   * all boundary pixels — can the snap find a real edge when the user is
   * near one? */
  recall: number;
  /** Harmonic mean of precision and recall (0 when either is 0). */
  f1: number;
  edgePixels: number;
  boundaryPixels: number;
}

/**
 * Flip-quality metric (plan §9 risk 5): how well does the snap's candidate
 * set agree with the true garment boundary? `boundary` is ground truth (1 on
 * boundary pixels, 0 elsewhere) — exact for synthetic maps, a human mask for
 * field data. Tolerance is in grid px (the snap radius is the honest
 * tolerance: a pull landing within it is a good pull).
 */
export function boundaryFidelity(
  edges: Uint8Array,
  boundary: Uint8Array,
  size: number,
  tolerance: number,
): BoundaryFidelity {
  const nearBoundary = dilate(boundary, size, tolerance);
  const nearEdge = dilate(edges, size, tolerance);

  let edgePixels = 0;
  let boundaryPixels = 0;
  let edgeHits = 0;
  let boundaryHits = 0;
  for (let i = 0; i < size * size; i++) {
    if (edges[i] === 1) {
      edgePixels++;
      if (nearBoundary[i] === 1) edgeHits++;
    }
    if (boundary[i] === 1) {
      boundaryPixels++;
      if (nearEdge[i] === 1) boundaryHits++;
    }
  }

  const precision = edgePixels > 0 ? edgeHits / edgePixels : 0;
  const recall = boundaryPixels > 0 ? boundaryHits / boundaryPixels : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  return { precision, recall, f1, edgePixels, boundaryPixels };
}

/** Chebyshev dilation of a binary set by `tolerance` px. */
function dilate(set: Uint8Array, size: number, tolerance: number): Uint8Array {
  const r = Math.max(1, Math.ceil(tolerance));
  const out = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let hit = 0;
      for (let dy = -r; dy <= r && !hit; dy++) {
        const by = y + dy;
        if (by < 0 || by >= size) continue;
        const row = by * size;
        for (let dx = -r; dx <= r; dx++) {
          const bx = x + dx;
          if (bx < 0 || bx >= size) continue;
          if ((set[row + bx] ?? 0) === 1) {
            hit = 1;
            break;
          }
        }
      }
      out[y * size + x] = hit;
    }
  }
  return out;
}

/**
 * Nearest edge pixel within `radius` grid px of (x, y); null when the touch
 * is not close enough to pull (or no edge is nearby). Distance is measured
 * to the edge pixel center from the float touch point.
 */
export function snapToEdge(
  edges: Uint8Array,
  size: number,
  x: number,
  y: number,
  radius: number,
): SnapPoint | null {
  const r = Math.ceil(radius);
  const xi = Math.round(x);
  const yi = Math.round(y);
  let best: SnapPoint | null = null;
  let bestD2 = radius * radius;
  for (let dy = -r; dy <= r; dy++) {
    const ey = yi + dy;
    if (ey < 0 || ey >= size) continue;
    const row = ey * size;
    for (let dx = -r; dx <= r; dx++) {
      const ex = xi + dx;
      if (ex < 0 || ex >= size) continue;
      if ((edges[row + ex] ?? 0) !== 1) continue;
      const ddx = ex - x;
      const ddy = ey - y;
      const d2 = ddx * ddx + ddy * ddy;
      if (d2 <= bestD2) {
        bestD2 = d2;
        best = { x: ex, y: ey };
      }
    }
  }
  return best;
}

export interface GridStats {
  /** Kept cells (value 1), grid px. */
  keptArea: number;
  /** All connected components (4-connectivity) — user edits are
   * authoritative, so nothing is rejected here (unlike cleanMask). */
  keptComponents: number;
  /** Largest-component area, grid px. */
  primaryArea: number;
}

/**
 * Connected-component census of a binary grid (4-connectivity) — the
 * keptComponents/primaryArea inputs maskStats needs on the edit-save path.
 */
export function gridStats(grid: Uint8Array, size: number): GridStats {
  const total = size * size;
  const labels = new Int32Array(total);
  const queue = new Int32Array(total);
  let keptComponents = 0;
  let keptArea = 0;
  let primaryArea = 0;

  for (let start = 0; start < total; start++) {
    if ((grid[start] ?? 0) !== 1 || labels[start] !== 0) continue;
    keptComponents++;
    let head = 0;
    let tail = 0;
    let area = 0;
    queue[tail] = start;
    tail++;
    labels[start] = keptComponents;
    while (head < tail) {
      const p = queue[head]!;
      head++;
      area++;
      const px = p % size;
      const py = (p - px) / size;
      // 4 neighbors: up / down / left / right
      if (py > 0 && labels[p - size] === 0 && (grid[p - size] ?? 0) === 1) {
        labels[p - size] = keptComponents;
        queue[tail] = p - size;
        tail++;
      }
      if (py < size - 1 && labels[p + size] === 0 && (grid[p + size] ?? 0) === 1) {
        labels[p + size] = keptComponents;
        queue[tail] = p + size;
        tail++;
      }
      if (px > 0 && labels[p - 1] === 0 && (grid[p - 1] ?? 0) === 1) {
        labels[p - 1] = keptComponents;
        queue[tail] = p - 1;
        tail++;
      }
      if (px < size - 1 && labels[p + 1] === 0 && (grid[p + 1] ?? 0) === 1) {
        labels[p + 1] = keptComponents;
        queue[tail] = p + 1;
        tail++;
      }
    }
    keptArea += area;
    if (area > primaryArea) primaryArea = area;
  }
  return { keptArea, keptComponents, primaryArea };
}

/**
 * Per-stroke undo stack (plan §5: touch-end snapshot, cap 25).
 * The owner pushes a copy BEFORE each stroke and pops it back on undo.
 */
export class UndoStack {
  private stack: Uint8Array[] = [];

  constructor(private readonly cap: number = UNDO_CAP) {}

  /** Push a pre-stroke snapshot; oldest dropped past the cap. */
  push(snapshot: Uint8Array): void {
    this.stack.push(snapshot);
    if (this.stack.length > this.cap) this.stack.shift();
  }

  /** Pop the most recent snapshot; null when nothing to undo. */
  pop(): Uint8Array | null {
    return this.stack.pop() ?? null;
  }

  clear(): void {
    this.stack.length = 0;
  }

  get size(): number {
    return this.stack.length;
  }
}
