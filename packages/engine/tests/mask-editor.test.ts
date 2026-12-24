import { describe, expect, it } from "vitest";
import {
  MASK_EDITOR_SIZE,
  SNAP_RADIUS,
  SOBEL_TAU_DEFAULT,
  UNDO_CAP,
  boundaryFidelity,
  buildEdgeSet,
  edgeSensitivity,
  gridStats,
  snapToEdge,
  sobelMagnitude,
  stampStroke,
  UndoStack,
} from "../src/mask-editor";

const S = 64;

function blankGrid(): Uint8Array {
  return new Uint8Array(S * S);
}

function at(grid: Uint8Array, x: number, y: number): number {
  return grid[y * S + x] ?? 0;
}

/** Deterministic PRNG — no Math.random in tests. */
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x1_0000_0000;
  };
}

/** Fraction of ones in a grid. */
function fillFraction(grid: Uint8Array): number {
  let n = 0;
  for (const v of grid) n += v;
  return n / grid.length;
}

describe("stampStroke", () => {
  it("single tap paints a disc of the requested radius", () => {
    const grid = blankGrid();
    stampStroke(grid, S, 32, 32, 32, 32, 3, 1);
    expect(at(grid, 32, 32)).toBe(1);
    expect(at(grid, 35, 32)).toBe(1); // radius 3 → +3 in range
    expect(at(grid, 36, 32)).toBe(0); // +4 outside
    const area = Math.round(fillFraction(grid) * S * S);
    // Integer disc radius 3: between pi·r² ≈ 28 and the bounding square 49.
    expect(area).toBeGreaterThanOrEqual(28);
    expect(area).toBeLessThanOrEqual(49);
  });

  it("drags a continuous line (no dotted gaps) between endpoints", () => {
    const grid = blankGrid();
    stampStroke(grid, S, 10, 32, 50, 32, 2, 1);
    for (let x = 10; x <= 50; x++) expect(at(grid, x, 32)).toBe(1);
  });

  it("erase polarity removes a hole inside a painted region", () => {
    const grid = blankGrid();
    stampStroke(grid, S, 32, 32, 32, 32, 6, 1);
    stampStroke(grid, S, 32, 32, 32, 32, 2, 0);
    expect(at(grid, 32, 32)).toBe(0);
    expect(at(grid, 35, 32)).toBe(1); // ring survives
  });

  it("erase reaches the grid border cells (T-289)", () => {
    const grid = new Uint8Array(S * S).fill(1);
    stampStroke(grid, S, 0, 0, 0, 0, 3, 0);
    expect(at(grid, 0, 0)).toBe(0);
    expect(at(grid, 3, 0)).toBe(0);
    expect(at(grid, 0, 3)).toBe(0);
    stampStroke(grid, S, S - 1, S - 1, S - 1, S - 1, 3, 0);
    expect(at(grid, S - 1, S - 1)).toBe(0);
    expect(at(grid, S - 4, S - 1)).toBe(0);
  });

  it("returns 0 when nothing changes (no-op stroke)", () => {
    const grid = blankGrid();
    expect(stampStroke(grid, S, 10, 10, 20, 20, 2, 0)).toBe(0);
    stampStroke(grid, S, 32, 32, 32, 32, 3, 1);
    // Same disc again → every cell already at the target value.
    expect(stampStroke(grid, S, 32, 32, 32, 32, 3, 1)).toBe(0);
  });
});

describe("sobelMagnitude", () => {
  it("flat map → zero everywhere", () => {
    const prob = new Float32Array(S * S).fill(0.4);
    const mag = sobelMagnitude(prob, S);
    expect(mag.every((v) => v === 0)).toBe(true);
  });

  it("1px step responds ≈4 (the kernel's unit-step scale)", () => {
    const prob = new Float32Array(S * S);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) prob[y * S + x] = x >= S / 2 ? 1 : 0;
    }
    const mag = sobelMagnitude(prob, S);
    let max = 0;
    for (const v of mag) max = Math.max(max, v);
    expect(max).toBeGreaterThan(3.9);
    expect(max).toBeLessThanOrEqual(4.001);
  });

  it("a 6px 0→1 ramp responds ≈1.33 (8 × slope)", () => {
    const prob = new Float32Array(S * S);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const v = x < 24 ? 0 : x >= 30 ? 1 : (x - 24) / 6;
        prob[y * S + x] = v;
      }
    }
    const mag = sobelMagnitude(prob, S);
    // Mid-ramp column (27,32): slope 1/6/px → Sobel ≈ 8/6 ≈ 1.33.
    const mid = mag[32 * S + 27] ?? 0;
    expect(mid).toBeGreaterThan(1.2);
    expect(mid).toBeLessThan(1.5);
  });
});

describe("buildEdgeSet", () => {
  it("flags the step column, leaves flat regions clean", () => {
    const prob = new Float32Array(S * S);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) prob[y * S + x] = x >= S / 2 ? 1 : 0;
    }
    const { edges, count } = buildEdgeSet(prob, S);
    expect(edges[32 * S + 32] ?? 0).toBe(1); // on the step
    expect(edges[32 * S + 5] ?? 0).toBe(0); // flat 0 side
    expect(edges[32 * S + 58] ?? 0).toBe(0); // flat 1 side
    expect(count).toBeGreaterThan(0);
  });

  it("band pixels (0.35–0.65) are edges even with zero gradient", () => {
    const prob = new Float32Array(S * S).fill(0.5); // constant → Sobel = 0
    const { edges } = buildEdgeSet(prob, S);
    expect(edges[S * 32 + 32] ?? 0).toBe(1);
  });

  it("confident flat regions (0.2) produce no edges", () => {
    const prob = new Float32Array(S * S).fill(0.2);
    const { count } = buildEdgeSet(prob, S);
    expect(count).toBe(0);
  });
});

describe("snapToEdge", () => {
  it("pulls a touch to the nearest edge within the radius", () => {
    // Horizontal edge at row 32.
    const edges = new Uint8Array(S * S);
    for (let x = 0; x < S; x++) edges[32 * S + x] = 1;
    const hit = snapToEdge(edges, S, 30, 34.2, SNAP_RADIUS);
    expect(hit).not.toBeNull();
    expect(hit!.y).toBe(32);
    expect(hit!.x).toBe(30);
  });

  it("returns null when the touch is outside the radius", () => {
    const edges = new Uint8Array(S * S);
    for (let x = 0; x < S; x++) edges[32 * S + x] = 1;
    expect(snapToEdge(edges, S, 30, 32 + SNAP_RADIUS + 1.5, SNAP_RADIUS)).toBeNull();
  });

  it("picks the NEAREST edge when several are in range", () => {
    const edges = new Uint8Array(S * S);
    for (let x = 0; x < S; x++) {
      edges[30 * S + x] = 1;
      edges[36 * S + x] = 1;
    }
    const hit = snapToEdge(edges, S, 20, 34, SNAP_RADIUS);
    expect(hit).not.toBeNull();
    expect(hit!.y).toBe(36); // closer to the touch at 34
  });
});

describe("gridStats", () => {
  it("counts one component for a single blob", () => {
    const grid = blankGrid();
    for (let y = 20; y < 30; y++) for (let x = 20; x < 30; x++) grid[y * S + x] = 1;
    const st = gridStats(grid, S);
    expect(st).toEqual({ keptArea: 100, keptComponents: 1, primaryArea: 100 });
  });

  it("separates disjoint blobs; primary = largest", () => {
    const grid = blankGrid();
    for (let y = 10; y < 14; y++) for (let x = 10; x < 14; x++) grid[y * S + x] = 1; // 16
    for (let y = 40; y < 50; y++) for (let x = 40; x < 50; x++) grid[y * S + x] = 1; // 100
    const st = gridStats(grid, S);
    expect(st.keptComponents).toBe(2);
    expect(st.keptArea).toBe(116);
    expect(st.primaryArea).toBe(100);
  });

  it("corner-touching cells are separate (4-connectivity)", () => {
    const grid = blankGrid();
    grid[10 * S + 10] = 1;
    grid[11 * S + 11] = 1; // diagonal only
    const st = gridStats(grid, S);
    expect(st.keptComponents).toBe(2);
  });

  it("empty grid → zeros", () => {
    const st = gridStats(blankGrid(), S);
    expect(st).toEqual({ keptArea: 0, keptComponents: 0, primaryArea: 0 });
  });
});

describe("UndoStack", () => {
  it("caps at UNDO_CAP and pops most-recent-first", () => {
    const u = new UndoStack();
    for (let i = 0; i < UNDO_CAP + 5; i++) u.push(new Uint8Array([i]));
    expect(u.size).toBe(UNDO_CAP);
    // Oldest 5 dropped: first pop is the last one pushed.
    expect(u.pop()![0]).toBe(UNDO_CAP + 4);
    u.clear();
    expect(u.size).toBe(0);
    expect(u.pop()).toBeNull();
  });
});

/**
 * τ CALIBRATION SPIKE (T-168 plan §9 risk 5, "T-168b spike measures flip
 * quality before snap ships").
 *
 * Real u2netp runs are remote-compute only, so the spike pins
 * SOBEL_TAU_DEFAULT on deterministic synthetic maps at the model's 320²
 * scale, against the two numbers that matter:
 *   1. the 99th percentile of Sobel response on quantization-noise flat
 *      regions (false edges in flat backgrounds must be rare), and
 *   2. the Sobel response of a real 6px garment-boundary transition
 *      (genuine edges must be caught).
 * The on-device flip-quality half (did the pull land where the user wanted)
 * rides the T-168c funnel: the editor reports `snapPulls` in the save
 * payload so post-ship pull rates are measurable.
 */
describe("τ calibration spike (synthetic 320² maps)", () => {
  const N = MASK_EDITOR_SIZE;
  const QUANT = 2 / 255; // JPEG quantization level on a 0..1 map

  /** Flat background + quantization noise, no structure. */
  function noiseOnlyMap(seed: number): Float32Array {
    const prob = new Float32Array(N * N);
    const rnd = lcg(seed);
    for (let i = 0; i < prob.length; i++) {
      prob[i] = 0.2 + (rnd() - 0.5) * QUANT;
    }
    return prob;
  }

  /** Synthetic capture: flat 0.2 background + garment blob with a 6px
   * linear 1→0.2 boundary falloff, plus quantization noise everywhere. */
  function blobMap(seed: number): Float32Array {
    const prob = new Float32Array(N * N);
    const rnd = lcg(seed);
    const cx = N / 2;
    const cy = N / 2;
    const rIn = 80;
    const band = 6;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const d = Math.hypot(x - cx, y - cy);
        let v: number;
        if (d <= rIn) v = 1;
        else if (d >= rIn + band) v = 0.2;
        else v = 1 - ((d - rIn) / band) * 0.8; // 1 → 0.2 over the band
        prob[y * N + x] = Math.max(0, Math.min(1, v + (rnd() - 0.5) * QUANT));
      }
    }
    return prob;
  }

  function quantile(sorted: number[], q: number): number {
    const idx = Math.min(sorted.length - 1, Math.floor(q * sorted.length));
    return sorted[idx] ?? 0;
  }

  it("SOBEL_TAU_DEFAULT sits between the noise floor and the real-ramp response", () => {
    // (1) Noise floor: 99th pct of Sobel on flat+noise.
    const noiseMag = sobelMagnitude(noiseOnlyMap(0x5eed), N);
    const noiseSorted = Array.from(noiseMag).sort((a, b) => a - b);
    const noiseFloor99 = quantile(noiseSorted, 0.99);

    // (2) Real boundary: median Sobel inside the blob's 6px transition ring.
    const prob = blobMap(0xbeef);
    const mag = sobelMagnitude(prob, N);
    const cx = N / 2;
    const cy = N / 2;
    const ring: number[] = [];
    for (let y = 20; y < N - 20; y++) {
      for (let x = 20; x < N - 20; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d > 81 && d < 85) ring.push(mag[y * N + x] ?? 0);
      }
    }
    const rampMedian = quantile(ring.sort((a, b) => a - b), 0.5);

    // Calibrated constant: no false edges in flat regions, real edges caught.
    expect(noiseFloor99).toBeLessThan(SOBEL_TAU_DEFAULT);
    expect(SOBEL_TAU_DEFAULT).toBeLessThan(rampMedian);
  });

  it("edge count is monotonic non-increasing in τ (sweep shape)", () => {
    const prob = blobMap(0xcafe);
    const rows = edgeSensitivity(prob, N, [0.005, 0.01, 0.02, 0.03, 0.05, 0.1]);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i]!.totalCount).toBeLessThanOrEqual(rows[i - 1]!.totalCount);
      expect(rows[i]!.bandCount).toBe(rows[i - 1]!.bandCount);
    }
  });

  it("at the shipped default the edge set is sparse (not the whole image)", () => {
    const prob = blobMap(0x1234);
    const { count } = buildEdgeSet(prob, N);
    expect(count).toBeGreaterThan(0);
    expect(count).toBeLessThan(N * N * 0.15);
  });

  it("flip quality: the edge set agrees with the true boundary (snap-ship gate)", () => {
    const prob = blobMap(0xbeef);
    const { edges } = buildEdgeSet(prob, N);
    // Ground truth: the 6px transition ring — the model's own uncertainty
    // zone, i.e. where the true garment boundary can be.
    const boundary = new Uint8Array(N * N);
    const cx = N / 2;
    const cy = N / 2;
    const rIn = 80;
    const band = 6;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d > rIn && d <= rIn + band) boundary[y * N + x] = 1;
      }
    }
    // Tolerance = the snap radius: a pull landing within it is a good pull.
    const fid = boundaryFidelity(edges, boundary, N, SNAP_RADIUS);
    // Precision: a snap pull rarely lands on a spurious edge.
    expect(fid.precision).toBeGreaterThan(0.7);
    // Recall: when the user is near the real boundary, the edge is findable.
    expect(fid.recall).toBeGreaterThan(0.9);
    expect(fid.f1).toBeGreaterThan(0.8);
  });
});
