/**
 * T-153 — denim wash unit tests (v2 wash-only; distress cut after real-crop
 * validation showed no signal — see ml/artifacts/denim_validate_masked.csv).
 *
 * Synthesizes flat RGBA crops (no fixtures). Targeted local check (fast,
 * deterministic); the oracle/A-B/uniqueness/fuzz gates run remote.
 */
import { describe, expect, it } from "vitest";
import { denimRead } from "../src/fabric";
import type { Garment } from "@styleme/schema";
import { weatherRule } from "../src/rules";

function flatCrop(w: number, h: number, r: number, g: number, b: number): Uint8Array {
  const px = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    px[i * 4] = r;
    px[i * 4 + 1] = g;
    px[i * 4 + 2] = b;
    px[i * 4 + 3] = 255;
  }
  return px;
}

/** White-backed composite: garment rectangle on near-white background. */
function compositeCrop(
  w: number,
  h: number,
  r: number,
  g: number,
  b: number,
  cover: number,
): Uint8Array {
  const px = flatCrop(w, h, 250, 250, 250);
  const x0 = Math.floor((w * (1 - cover)) / 2);
  const x1 = w - x0;
  const y0 = Math.floor((h * (1 - cover)) / 2);
  const y1 = h - y0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const o = (y * w + x) * 4;
      px[o] = r;
      px[o + 1] = g;
      px[o + 2] = b;
      px[o + 3] = 255;
    }
  }
  return px;
}

describe("denimRead (T-153 D15, wash-only v2)", () => {
  it("bands wash by median value: dark raw indigo", () => {
    const read = denimRead(flatCrop(32, 32, 30, 40, 80), 32, 32);
    expect(read).not.toBeNull();
    expect(read!.wash).toBe("dark");
  });

  it("bands wash by median value: mid wash", () => {
    const read = denimRead(flatCrop(32, 32, 110, 120, 150), 32, 32);
    expect(read!.wash).toBe("medium");
  });

  it("bands wash by median value: light wash", () => {
    const read = denimRead(flatCrop(32, 32, 200, 205, 215), 32, 32);
    expect(read!.wash).toBe("light");
  });

  it("background exclusion: dark denim on a white composite reads dark, not light (the validated v2 fix)", () => {
    // 40% garment coverage on near-white — the unmasked median would be
    // background-dominated (~0.95 → light); v2 must read the garment.
    const read = denimRead(compositeCrop(64, 64, 30, 40, 80, 0.4), 64, 64);
    expect(read).not.toBeNull();
    expect(read!.wash).toBe("dark");
  });

  it("background exclusion: light denim on a white composite still reads light", () => {
    const read = denimRead(compositeCrop(64, 64, 200, 205, 215, 0.4), 64, 64);
    expect(read!.wash).toBe("light");
  });

  it("respects alpha masks (PNG cutout path)", () => {
    const px = flatCrop(32, 32, 30, 40, 80);
    for (let i = 0; i < 32 * 32; i++) {
      if (i % 32 < 16) px[i * 4 + 3] = 0; // half transparent
    }
    const read = denimRead(px, 32, 32);
    expect(read!.wash).toBe("dark");
  });

  it("returns null on tiny or empty-mask crops", () => {
    expect(denimRead(flatCrop(4, 4, 30, 40, 80), 4, 4)).toBeNull();
    const empty = new Uint8Array(16 * 16 * 4); // all alpha 0
    expect(denimRead(empty, 16, 16)).toBeNull();
  });
});

function g(id: string, slot: "shoes" | "bottom", over: Record<string, unknown>): Garment {
  return {
    id,
    attrs: {
      slot,
      colors: ["black"],
      pattern: "solid",
      fit: "regular",
      formality: 3,
      season: "all",
      material: "medium",
      ...over,
    },
    status: "available",
    photoRef: `local://${id}`,
    addedAt: Date.UTC(2026, 11, 1),
    lastWornAt: null,
    corrections: [],
  } as Garment;
}

describe("T-153 consumer", () => {
  it("weatherRule heat: light-wash denim gets the seasonality relief note (behind the fabric gate)", () => {
    const hot = { tempC: 30, isRaining: false };
    const mk = (denim?: Garment["attrs"]["denim"]) =>
      weatherRule(
        [
          g("t", "shoes", { slot: "shoes", colors: ["white"], formality: 2 }),
          g("b", "bottom", {
            denim,
            colors: ["blue"],
            formality: 2,
            // Same-gate policy: the denim read only exists alongside a
            // confident fabric read — the consumer enforces it.
            fabric: denim ? { class: "denim", confidence: 0.9 } : undefined,
          }),
        ],
        {
          context: { occasion: "casual", mood: "none", weather: hot, now: 0 } as never,
          prefs: {} as never,
          wardrobeHasNeutral: true,
        },
      );
    const withLight = mk({ wash: "light" });
    expect(withLight.text).toContain("light-wash denim for the heat");
    const noRead = mk(undefined);
    expect(noRead.text).not.toContain("light-wash denim for the heat");
    const darkRead = mk({ wash: "dark" });
    expect(darkRead.text).not.toContain("light-wash denim for the heat");
  });
});
