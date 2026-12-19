/**
 * T-155 (D20) runtime cutout quality gate — pure stats tests for
 * `maskQuality` + `isoperimetricRatio` (the T-140 flywheel thresholds at
 * capture time).
 */
import { describe, expect, it } from "vitest";
import {
  isoperimetricRatio,
  maskQuality,
  MASK_MAX_COMPONENTS,
  MASK_MIN_ISOPERIMETRIC,
  MASK_MIN_PRIMARY_SHARE,
} from "../src/mask";

describe("T-155 isoperimetricRatio", () => {
  it("scores a compact blob high and scattered pixels below the floor", () => {
    const w = 64;
    const h = 64;
    const circle = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = x - 32;
        const dy = y - 32;
        if (dx * dx + dy * dy <= 20 * 20) circle[y * w + x] = 1;
      }
    }
    const isoCircle = isoperimetricRatio(circle, w, h);
    expect(isoCircle).toBeGreaterThan(0.4);

    // 5×5 grid of single pixels — fractal-like mask.
    const scattered = new Float32Array(w * h);
    for (let gy = 0; gy < 5; gy++) {
      for (let gx = 0; gx < 5; gx++) {
        scattered[(8 + gy * 10) * w + (8 + gx * 10)] = 1;
      }
    }
    const isoScattered = isoperimetricRatio(scattered, w, h);
    expect(isoScattered).toBeLessThan(MASK_MIN_ISOPERIMETRIC);

    // A long thin belt (20×1) stays above the extreme-roughness floor.
    const belt = new Float32Array(w * h);
    for (let x = 10; x < 30; x++) belt[32 * w + x] = 1;
    const isoBelt = isoperimetricRatio(belt, w, h);
    expect(isoBelt).toBeGreaterThan(MASK_MIN_ISOPERIMETRIC);
    expect(isoBelt).toBeLessThan(isoCircle);

    expect(isoperimetricRatio(new Float32Array(10), 64, 64)).toBe(0);
  });
});

describe("T-155 maskQuality gate", () => {
  const clean = { coverage: 0.3, keptComponents: 1, primaryShare: 1, isoperimetric: 0.6 };

  it("passes a clean single-component mask with a high score", () => {
    const q = maskQuality(clean);
    expect(q.fragmented).toBe(false);
    expect(q.score).toBeGreaterThan(0.9);
  });

  it("rejects many detached components (T-140 threshold)", () => {
    const q = maskQuality({ ...clean, keptComponents: MASK_MAX_COMPONENTS + 1 });
    expect(q.fragmented).toBe(true);
  });

  it("rejects a minority primary component (T-140 threshold)", () => {
    const q = maskQuality({ ...clean, primaryShare: MASK_MIN_PRIMARY_SHARE - 0.1 });
    expect(q.fragmented).toBe(true);
  });

  it("rejects extreme boundary roughness", () => {
    const q = maskQuality({ ...clean, isoperimetric: MASK_MIN_ISOPERIMETRIC - 0.01 });
    expect(q.fragmented).toBe(true);
  });

  it("keeps the boundary cases inside the gate", () => {
    expect(maskQuality({ ...clean, keptComponents: MASK_MAX_COMPONENTS }).fragmented).toBe(false);
    expect(maskQuality({ ...clean, primaryShare: MASK_MIN_PRIMARY_SHARE }).fragmented).toBe(false);
    expect(maskQuality({ ...clean, isoperimetric: MASK_MIN_ISOPERIMETRIC }).fragmented).toBe(false);
  });

  it("score drops as quality degrades", () => {
    const good = maskQuality(clean).score;
    const many = maskQuality({ ...clean, keptComponents: 4, primaryShare: 0.7 }).score;
    const bad = maskQuality({ ...clean, keptComponents: 6, primaryShare: 0.3, isoperimetric: 0.02 }).score;
    expect(good).toBeGreaterThan(many);
    expect(many).toBeGreaterThan(bad);
  });
});
