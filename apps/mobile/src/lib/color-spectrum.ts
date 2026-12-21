/**
 * T-166: pure HSV/RGB helpers for the full-spectrum color picker.
 *
 * The engine's color rules still speak the 16 palette anchors (`ColorName`);
 * the picker lets a user choose ANY color visually and maps it to the
 * nearest anchor for rules, while preserving the precise HSV pick alongside
 * it (`GarmentAttrs.colorHsv`).
 */

export interface Hsv {
  /** Hue in degrees, 0..360. */
  h: number;
  /** Saturation 0..1. */
  s: number;
  /** Value / brightness 0..1. */
  v: number;
}

export function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

export function normalizeHue(h: number): number {
  return ((h % 360) + 360) % 360;
}

/** HSV -> [r,g,b] 0..255. */
export function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const hh = normalizeHue(h);
  const ss = clamp01(s);
  const vv = clamp01(v);
  const c = vv * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = vv - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

/** [r,g,b] 0..255 -> HSV (hue 0..360, s/v 0..1). */
export function rgbToHsv(r: number, g: number, b: number): Hsv {
  const rr = clamp01(r / 255);
  const gg = clamp01(g / 255);
  const bb = clamp01(b / 255);
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const d = max - min;
  let h = 0;
  if (d > 1e-9) {
    if (max === rr) h = 60 * (((gg - bb) / d) % 6);
    else if (max === gg) h = 60 * ((bb - rr) / d + 2);
    else h = 60 * ((rr - gg) / d + 4);
  }
  return { h: normalizeHue(h), s: max <= 1e-9 ? 0 : d / max, v: max };
}

/** HSV -> "#RRGGBB". */
export function hsvToHex(h: number, s: number, v: number): string {
  const [r, g, b] = hsvToRgb(h, s, v);
  const hex = (n: number) => n.toString(16).padStart(2, "0").toUpperCase();
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/** "#RRGGBB" or "#RGB" -> [r,g,b] 0..255. */
export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  if (full.length !== 6 || /[^0-9a-fA-F]/.test(full)) return [0, 0, 0];
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ];
}

/** Shortest circular hue distance in degrees (0..180). */
function hueDistance(a: number, b: number): number {
  const d = Math.abs(normalizeHue(a) - normalizeHue(b));
  return d > 180 ? 360 - d : d;
}

/**
 * Nearest palette anchor in HSV space (not raw RGB — RGB distance maps a
 * light green onto tan because tan is closer in luminance; hue/chroma first
 * maps it onto green, which is what a user means).
 *
 * Low-saturation picks (greys/off-whites/blacks) compare against the neutral
 * anchors by brightness only. `distance` is the normalized HSV score
 * (0 = exact anchor; only meaningful for ordering).
 */
export function nearestPaletteAnchor(
  h: number,
  s: number,
  v: number,
  palette: Record<string, string>,
): { name: string; hex: string; distance: number } {
  const hh = normalizeHue(h);
  const ss = clamp01(s);
  const vv = clamp01(v);
  const entries = Object.entries(palette).map(([name, hex]) => {
    const [r, g, b] = hexToRgb(hex);
    return { name, hex, hsv: rgbToHsv(r, g, b) };
  });
  let bestName = entries[0]?.name ?? "black";
  let bestHex = entries[0]?.hex ?? "#000000";
  let bestScore = Infinity;
  const neutral = ss < 0.08;
  for (const e of entries) {
    let score: number;
    if (neutral) {
      // Only low-chroma anchors can be a grey/black/white match.
      if (e.hsv.s >= 0.2) continue;
      score = Math.abs(e.hsv.v - vv);
    } else {
      const dh = hueDistance(hh, e.hsv.h) / 180;
      const ds = Math.abs(ss - e.hsv.s);
      const dv = Math.abs(vv - e.hsv.v);
      score = dh * dh * 4 + ds * ds * 1.5 + dv * dv * 0.5;
    }
    if (score < bestScore) {
      bestScore = score;
      bestName = e.name;
      bestHex = e.hex;
    }
  }
  return { name: bestName, hex: bestHex, distance: bestScore };
}
