/**
 * Real on-device tagger: MobileCLIP-S1 (ONNX) + prompt embeddings + probes.
 *
 * Requires a dev build (onnxruntime-react-native is a native module). The mock
 * tagger remains the fallback so the product loop works in Expo Go.
 */
import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import jpeg from "jpeg-js";
import type { ColorName, Fit, GarmentAttrs, Pattern, Slot } from "@styleme/schema";
import { classifyFabric, denimRead } from "@styleme/engine";
import { bumpFunnel } from "./db";
import { paletteSwatch } from "@styleme/design";
import { decodePngRgba } from "./png";
import { errorText, log, logError, logWarn } from "./pipeline-log";
import { mockTagger, type TaggedGarment, type VisionTagger } from "./vision";

type OrtModule = typeof import("onnxruntime-react-native");
let ortModule: OrtModule | null = null;
function ort(): OrtModule {
  if (!ortModule) ortModule = require("onnxruntime-react-native") as OrtModule;
  return ortModule;
}

const SIZE = 256;
const SUBTYPE_SIZE = 224;
// ImageNet normalization — used ONLY by the MobileNet slot/subtype heads
// (trained with torchvision Normalize(0.485.., 0.229..)).
// T-161: MobileCLIP-S1 takes RAW 0..1 input (open_clip preprocess is
// Normalize(mean=0, std=1)); clipInput() below feeds it unnormalized.
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

interface Probe {
  labels: string[];
  W: number[][];
  b: number[];
  acc?: number;
}

interface PromptFile {
  dim: number;
  vectors: number[][];
}

interface TaxonomyFile {
  prompts: string[];
}

const prompts = require("../../assets/vision/prompt_embeddings.json") as PromptFile;
const taxonomy = require("../../assets/vision/taxonomy.json") as TaxonomyFile;
const probes = require("../../assets/vision/probes.json") as Record<string, Probe>;
const subtypeMeta = require("../../assets/vision/subtype_mobilenet.json") as {
  labels: string[];
  slot_by_label: Record<string, string>;
  /** T-162: fine label -> engine-compatible stored string ("sneaker"->"sneakers"). */
  store_as?: Record<string, string>;
  /** T-162 hierarchical fallback: fine label -> v1-era coarse parent. */
  parent_by_label?: Record<string, string>;
  /** Confidence floor below which the coarse parent emits instead. */
  parent_fallback?: number;
};
// T-203: worn-robust slot head (T-183 full run: worn 88.2% / FPI 97.9%, 6MB,
// same MobileNetV3-Small contract). Replaces slot_background_aug (95.5%/32.4%).
const slotMeta = require("../../assets/vision/slot_worn_aug.json") as { labels: string[] };

function groupRows(group: string): { values: string[]; rows: number[][] } {
  const values: string[] = [];
  const rows: number[][] = [];
  taxonomy.prompts.forEach((p, i) => {
    const [g, v] = p.split(":");
    if (g === group && v) {
      values.push(v);
      rows.push(prompts.vectors[i]!);
    }
  });
  return { values, rows };
}

function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!;
  return s;
}

function normalize(v: number[]): number[] {
  let n = 0;
  for (const x of v) n += x * x;
  n = Math.sqrt(n) || 1;
  return v.map((x) => x / n);
}

/** Uint8Array -> base64 (RN-safe: no Buffer dependency). */
function b64FromBytes(bytes: Uint8Array): string {
  let bin = "";
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CH));
  }
  if (typeof btoa === "function") return btoa(bin);
  const lookup = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]!, b1 = bytes[i + 1] ?? 0, b2 = bytes[i + 2] ?? 0;
    out += lookup[b0 >> 2]! + lookup[((b0 & 3) << 4) | (b1 >> 4)]!;
    out += bytes[i + 1] === undefined ? "=" : lookup[((b1 & 15) << 2) | (b2 >> 6)]!;
    out += bytes[i + 2] === undefined ? "=" : lookup[b2 & 63]!;
  }
  return out;
}

function topLabels(logits: number[], labels: string[], k = 3): string {
  const max = Math.max(...logits);
  const exps = logits.map((x) => Math.exp(x - max));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;
  return logits
    .map((_, i) => i)
    .sort((a, b) => (logits[b] ?? 0) - (logits[a] ?? 0))
    .slice(0, k)
    .map((i) => `${labels[i] ?? i}=${((exps[i] ?? 0) / sum).toFixed(2)}`)
    .join(" ");
}

function softmaxProb(logits: number[], index: number): number {
  const max = Math.max(...logits);
  let sum = 0;
  for (const x of logits) sum += Math.exp(x - max);
  if (sum === 0) return 0;
  return Math.exp((logits[index] ?? 0) - max) / sum;
}

function zeroShot(embedding: number[], group: string): string | null {
  const { values, rows } = groupRows(group);
  if (rows.length === 0) return null;
  let best = -Infinity;
  let label: string | null = null;
  rows.forEach((r, i) => {
    const s = dot(embedding, r);
    if (s > best) {
      best = s;
      label = values[i]!;
    }
  });
  return label;
}

function applyProbe(embedding: number[], group: string): string | null {
  const p = probes[group];
  if (!p) return null;
  let best = -Infinity;
  let label: string | null = null;
  p.W.forEach((row, i) => {
    const s = dot(row, embedding) + (p.b[i] ?? 0);
    if (s > best) {
      best = s;
      label = p.labels[i] ?? null;
    }
  });
  return label;
}

/** T-188: probe argmax + softmax confidence over the linear logits (fabric probe). */
function applyProbeWithConfidence(
  embedding: number[],
  group: string,
): { label: string; confidence: number } | null {
  const p = probes[group];
  if (!p || p.labels.length === 0 || p.W.length === 0) return null;
  const logits = p.W.map((row, i) => dot(row, embedding) + (p.b[i] ?? 0));
  let best = 0;
  for (let i = 1; i < logits.length; i++) {
    if ((logits[i] ?? -Infinity) > (logits[best] ?? -Infinity)) best = i;
  }
  const label = p.labels[best] ?? null;
  if (!label) return null;
  return { label, confidence: softmaxProb(logits, best) };
}

const PALETTE_RGB = Object.entries(paletteSwatch).map(([name, hex]) => {
  const n = parseInt(hex.slice(1), 16);
  return { name, r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
});

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

interface RgbaImage {
  data: Uint8Array;
  width: number;
  height: number;
  /** True for cutout PNGs; false for camera JPEG fallbacks. */
  hasAlpha: boolean;
  /** Opaque-pixel bounds, null when there is no meaningful alpha. */
  box: Box | null;
}

function opaqueBox(src: Uint8Array, w: number, h: number): Box | null {
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  let count = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if ((src[(y * w + x) * 4 + 3] ?? 0) > 24) {
        count++;
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (x > x1) x1 = x;
        if (y > y1) y1 = y;
      }
    }
  }
  // A few stray pixels are not a garment; use the full frame instead.
  if (x1 < 0 || count < w * h * 0.005) return null;
  return { x0, y0, x1, y1 };
}

function median(values: number[]): number {
  values.sort((a, b) => a - b);
  return values[Math.floor(values.length / 2)] ?? 0;
}

/** Median color of the garment -> nearest palette anchor. Alpha-aware. */
/** Continuous colorimetry scores (T-112) computed alongside the dominant color. */
export interface ColorimetryScores {
  chroma: number;
  valueScore: number;
  warmth: number;
  neutrality: number;
  vibrancy: number;
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const d = max - min;
  let hue = 0;
  if (d > 0) {
    if (max === rr) hue = ((gg - bb) / d + (gg < bb ? 6 : 0)) * 60;
    else if (max === gg) hue = ((bb - rr) / d + 2) * 60;
    else hue = ((rr - gg) / d + 4) * 60;
  }
  return [hue, max === 0 ? 0 : d / max, max];
}

/** S-weighted circular distance of a hue from the warm arc (330°-60°); 0=cool .. 1=warm. */
function warmArcCloseness(hue: number, sat: number): number {
  // hue within [330,360)∪[0,60] is warm; distance measured in degrees to that arc, max 150°.
  const inWarm = hue >= 330 || hue <= 60;
  if (inWarm) return sat; // fully warm when saturated; desaturated warm hues drift cool
  const d = hue < 180 ? 60 - hue : hue - 330 + (hue > 330 ? 0 : 360);
  const dist = Math.min(Math.abs(hue - 60), Math.abs(hue - 330), Math.abs(hue + 30) % 360);
  const norm = Math.max(0, 1 - Math.min(dist, 150) / 150);
  return norm * sat;
}

/**
 * Classical-CV continuous scores from the same opaque-pixel walk that feeds
 * dominantColor. Median-based (noise-safe); all outputs 0..1.
 */
export function colorimetry(
  src: Uint8Array,
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  step: number,
  hasAlpha: boolean,
  slotMass: number,
): ColorimetryScores | null {
  const sats: number[] = [];
  const vals: number[] = [];
  const warm: number[] = [];
  for (let y = y0; y < y1; y += step) {
    for (let x = x0; x < x1; x += step) {
      const i = (y * w + x) * 4;
      if (hasAlpha && (src[i + 3] ?? 0) < 200) continue;
      const [hue, s, v] = rgbToHsv(src[i] ?? 0, src[i + 1] ?? 0, src[i + 2] ?? 0);
      sats.push(s);
      vals.push(v);
      warm.push(warmArcCloseness(hue, s));
    }
  }
  if (sats.length === 0) return null;
  const chroma = median(sats);
  const valueScore = median(vals);
  const warmth = median(warm);
  // Extreme value = very dark or very bright; midrange + low chroma reads neutral.
  const extreme = Math.max(0, Math.abs(valueScore - 0.5) * 2 - 0.35);
  const neutrality = Math.max(0, Math.min(1, 1 - chroma * 1.6 - extreme * 0.4));
  const vibrancy = Math.max(0, Math.min(1, chroma * Math.max(0.3, slotMass)));
  return { chroma, valueScore, warmth, neutrality, vibrancy };
}

/** Slot visual-mass weights for vibrancy (mirrors engine SLOT_MASS semantics). */
const SLOT_MASS_LOOKUP: Record<string, number> = {
  top: 1,
  bottom: 1,
  dress: 1.4,
  outerwear: 1,
  shoes: 0.4,
  accessory: 0.3,
};

/** Region+step walk shared with dominantColor; mass-weighted vibrancy per T-112. */
function colorimetryFromImage(img: RgbaImage, slot: Slot): ColorimetryScores {
  const { data: src, width: w, height: h, hasAlpha, box } = img;
  let x0 = Math.floor(w * 0.2);
  let x1 = Math.floor(w * 0.8);
  let y0 = Math.floor(h * 0.2);
  let y1 = Math.floor(h * 0.8);
  if (hasAlpha && box) {
    x0 = box.x0;
    y0 = box.y0;
    x1 = box.x1 + 1;
    y1 = box.y1 + 1;
  }
  const area = Math.max(1, (x1 - x0) * (y1 - y0));
  const step = Math.max(1, Math.floor(Math.sqrt(area / 4096)));
  const mass = SLOT_MASS_LOOKUP[slot] ?? 0.5;
  return (
    colorimetry(src, w, h, x0, y0, x1, y1, step, hasAlpha, mass) ?? {
      chroma: 0,
      valueScore: 0.5,
      warmth: 0,
      neutrality: 0.5,
      vibrancy: 0,
    }
  );
}

function dominantColor(img: RgbaImage): ColorName {
  const { data: src, width: w, height: h, hasAlpha, box } = img;
  let x0 = Math.floor(w * 0.2);
  let x1 = Math.floor(w * 0.8);
  let y0 = Math.floor(h * 0.2);
  let y1 = Math.floor(h * 0.8);
  if (hasAlpha && box) {
    x0 = box.x0;
    y0 = box.y0;
    x1 = box.x1 + 1;
    y1 = box.y1 + 1;
  }
  const area = Math.max(1, (x1 - x0) * (y1 - y0));
  const step = Math.max(1, Math.floor(Math.sqrt(area / 4096)));
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  for (let y = y0; y < y1; y += step) {
    for (let x = x0; x < x1; x += step) {
      const i = (y * w + x) * 4;
      if (hasAlpha && (src[i + 3] ?? 0) < 200) continue;
      rs.push(src[i] ?? 0);
      gs.push(src[i + 1] ?? 0);
      bs.push(src[i + 2] ?? 0);
    }
  }
  if (rs.length === 0) {
    const i = (Math.floor(h / 2) * w + Math.floor(w / 2)) * 4;
    rs.push(src[i] ?? 0);
    gs.push(src[i + 1] ?? 0);
    bs.push(src[i + 2] ?? 0);
  }
  const [r, g, b] = [median(rs), median(gs), median(bs)];
  let best = PALETTE_RGB[0]!;
  let bestD = Infinity;
  for (const p of PALETTE_RGB) {
    const d = (p.r - r) ** 2 + (p.g - g) ** 2 + (p.b - b) ** 2;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best.name as ColorName;
}

/** Stretch a full frame to a square model input (JPEG fallback path). */
function resizeRgba(src: Uint8Array, sw: number, sh: number, size: number): Float32Array {
  const out = new Float32Array(3 * size * size);
  const plane = size * size;
  for (let y = 0; y < size; y++) {
    const sy = Math.min(sh - 1, Math.floor((y * sh) / size));
    for (let x = 0; x < size; x++) {
      const sx = Math.min(sw - 1, Math.floor((x * sw) / size));
      const si = (sy * sw + sx) * 4;
      const di = y * size + x;
      out[di] = ((src[si] ?? 0) / 255 - MEAN[0]!) / STD[0]!;
      out[plane + di] = ((src[si + 1] ?? 0) / 255 - MEAN[1]!) / STD[1]!;
      out[2 * plane + di] = ((src[si + 2] ?? 0) / 255 - MEAN[2]!) / STD[2]!;
    }
  }
  return out;
}

/**
 * Square, white-background, bbox-centered garment crop for the product-trained
 * heads. The flat-lay model never saw a grey bed-sized canvas; feeding it one
 * was the main reason slot predictions collapsed to bottom/accessory.
 */
function garmentInput(img: RgbaImage, size: number): Float32Array {
  if (!img.hasAlpha || !img.box) return resizeRgba(img.data, img.width, img.height, size);
  const { data, width: w, height: h, box } = img;
  const bw = box.x1 - box.x0 + 1;
  const bh = box.y1 - box.y0 + 1;
  const side = Math.max(16, Math.max(bw, bh) * 1.08);
  const cx = (box.x0 + box.x1 + 1) / 2;
  const cy = (box.y0 + box.y1 + 1) / 2;
  const left = cx - side / 2;
  const top = cy - side / 2;
  const out = new Float32Array(3 * size * size);
  const plane = size * size;
  for (let y = 0; y < size; y++) {
    const fy = top + ((y + 0.5) * side) / size;
    for (let x = 0; x < size; x++) {
      const fx = left + ((x + 0.5) * side) / size;
      let r = 255;
      let g = 255;
      let b = 255;
      if (fx >= 0 && fy >= 0 && fx < w && fy < h) {
        const si = (Math.floor(fy) * w + Math.floor(fx)) * 4;
        const a = (data[si + 3] ?? 0) / 255;
        r = (data[si] ?? 0) * a + 255 * (1 - a);
        g = (data[si + 1] ?? 0) * a + 255 * (1 - a);
        b = (data[si + 2] ?? 0) * a + 255 * (1 - a);
      }
      const di = y * size + x;
      out[di] = (r / 255 - MEAN[0]!) / STD[0]!;
      out[plane + di] = (g / 255 - MEAN[1]!) / STD[1]!;
      out[2 * plane + di] = (b / 255 - MEAN[2]!) / STD[2]!;
    }
  }
  return out;
}

/**
 * T-161: MobileCLIP-S1 input — white-composited, bbox-centred square crop,
 * bilinear sampled, RAW 0..1 (no mean/std; open_clip preprocess is
 * Normalize(0,0,0 / 1,1,1) + bilinear resize + center crop). The MobileNet
 * slot/subtype heads keep using garmentInput() with ImageNet normalization.
 */
function whitePixel(data: Uint8Array, w: number, h: number, x: number, y: number): [number, number, number] {
  if (x < 0 || y < 0 || x >= w || y >= h) return [255, 255, 255];
  const i = (y * w + x) * 4;
  const a = (data[i + 3] ?? 0) / 255;
  return [
    (data[i] ?? 0) * a + 255 * (1 - a),
    (data[i + 1] ?? 0) * a + 255 * (1 - a),
    (data[i + 2] ?? 0) * a + 255 * (1 - a),
  ];
}

function clipInput(img: RgbaImage, size: number): Float32Array {
  const { data, width: w, height: h, box } = img;
  const out = new Float32Array(3 * size * size);
  const plane = size * size;
  if (!img.hasAlpha || !box) {
    // JPEG fallback (no alpha): bilinear stretch of the full frame, raw 0..1.
    for (let y = 0; y < size; y++) {
      const fy = Math.max(0, Math.min(h - 1, ((y + 0.5) * h) / size - 0.5));
      const y0 = Math.floor(fy);
      const y1 = Math.min(h - 1, y0 + 1);
      const wy = fy - y0;
      for (let x = 0; x < size; x++) {
        const fx = Math.max(0, Math.min(w - 1, ((x + 0.5) * w) / size - 0.5));
        const x0 = Math.floor(fx);
        const x1 = Math.min(w - 1, x0 + 1);
        const wx = fx - x0;
        const di = y * size + x;
        for (let c = 0; c < 3; c++) {
          const p00 = data[(y0 * w + x0) * 4 + c] ?? 0;
          const p10 = data[(y0 * w + x1) * 4 + c] ?? 0;
          const p01 = data[(y1 * w + x0) * 4 + c] ?? 0;
          const p11 = data[(y1 * w + x1) * 4 + c] ?? 0;
          const top = p00 * (1 - wx) + p10 * wx;
          const bot = p01 * (1 - wx) + p11 * wx;
          out[c * plane + di] = (top * (1 - wy) + bot * wy) / 255;
        }
      }
    }
    return out;
  }
  const bw = box.x1 - box.x0 + 1;
  const bh = box.y1 - box.y0 + 1;
  const side = Math.max(16, Math.max(bw, bh) * 1.08);
  const cx = (box.x0 + box.x1 + 1) / 2;
  const cy = (box.y0 + box.y1 + 1) / 2;
  const left = cx - side / 2;
  const top = cy - side / 2;
  for (let y = 0; y < size; y++) {
    const fy = top + ((y + 0.5) * side) / size - 0.5;
    const y0 = Math.floor(fy);
    const wy = fy - y0;
    for (let x = 0; x < size; x++) {
      const fx = left + ((x + 0.5) * side) / size - 0.5;
      const x0 = Math.floor(fx);
      const wx = fx - x0;
      const p00 = whitePixel(data, w, h, x0, y0);
      const p10 = whitePixel(data, w, h, x0 + 1, y0);
      const p01 = whitePixel(data, w, h, x0, y0 + 1);
      const p11 = whitePixel(data, w, h, x0 + 1, y0 + 1);
      const di = y * size + x;
      for (let c = 0; c < 3; c++) {
        const topv = p00[c]! * (1 - wx) + p10[c]! * wx;
        const botv = p01[c]! * (1 - wx) + p11[c]! * wx;
        out[c * plane + di] = (topv * (1 - wy) + botv * wy) / 255;
      }
    }
  }
  return out;
}

async function decode(uri: string): Promise<RgbaImage> {
  const bytes = await new File(uri).bytes();
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    const png = decodePngRgba(bytes);
    return { ...png, hasAlpha: true, box: opaqueBox(png.data, png.width, png.height) };
  }
  const raw = jpeg.decode(bytes, { useTArray: true, maxMemoryUsageInMB: 1024 });
  return { data: raw.data as Uint8Array, width: raw.width, height: raw.height, hasAlpha: false, box: null };
}

class OnnxTagger implements VisionTagger {
  readonly name = "mobileclip-s1-onnx";
  /** T-207: true when the main model failed to load and tag() fell back to mock. */
  degraded = false;
  private session: Promise<import("onnxruntime-react-native").InferenceSession> | null = null;
  private subtypeSession: Promise<import("onnxruntime-react-native").InferenceSession> | null = null;
  private slotSession: Promise<import("onnxruntime-react-native").InferenceSession> | null = null;
  /** Confidence of the last tag() call — read by tagWithConfidence(). */
  private lastSlotConfidence = 0;
  /** b64(raw LE float32) of the last tag() call's 512-d MobileCLIP embedding — T-095. */
  lastEmbedding: string | undefined;

  /** T-251: probe the main encoder so health reflects a real load attempt.
   * Never throws — a failed load sets `degraded` and returns false. */
  async checkHealth(): Promise<boolean> {
    try {
      await this.load();
      return !this.degraded;
    } catch {
      return false;
    }
  }

  private load(): Promise<import("onnxruntime-react-native").InferenceSession> {
    if (!this.session) {
      this.session = (async () => {
        const asset = Asset.fromModule(require("../../assets/vision/mobileclip_s1_image.onnx"));
        await asset.downloadAsync();
        const path = (asset.localUri ?? asset.uri).replace(/^file:\/\//, "");
        const created = await ort().InferenceSession.create(path, { executionProviders: ["cpu"] });
        this.degraded = false;
        return created;
      })().catch((err: unknown) => {
        // T-207: never cache a rejected session promise — the next tag() retries.
        this.session = null;
        this.degraded = true;
        throw err;
      });
    }
    return this.session;
  }

  private loadSubtype(): Promise<import("onnxruntime-react-native").InferenceSession> {
    if (!this.subtypeSession) {
      this.subtypeSession = (async () => {
        const asset = Asset.fromModule(require("../../assets/vision/subtype_mobilenet.onnx"));
        await asset.downloadAsync();
        const path = (asset.localUri ?? asset.uri).replace(/^file:\/\//, "");
        return ort().InferenceSession.create(path, { executionProviders: ["cpu"] });
      })().catch((err: unknown) => {
        this.subtypeSession = null;
        throw err;
      });
    }
    return this.subtypeSession;
  }

  private loadSlot(): Promise<import("onnxruntime-react-native").InferenceSession> {
    if (!this.slotSession) {
      this.slotSession = (async () => {
        const asset = Asset.fromModule(require("../../assets/vision/slot_worn_aug.onnx"));
        await asset.downloadAsync();
        const path = (asset.localUri ?? asset.uri).replace(/^file:\/\//, "");
        return ort().InferenceSession.create(path, { executionProviders: ["cpu"] });
      })().catch((err: unknown) => {
        this.slotSession = null;
        throw err;
      });
    }
    return this.slotSession;
  }

  private async classifySlot(img: RgbaImage): Promise<{ label: Slot; confidence: number } | undefined> {
    const start = Date.now();
    log("tag", "slot model start");
    const session = await this.loadSlot();
    const input = garmentInput(img, SUBTYPE_SIZE);
    const tensor = new (ort().Tensor)("float32", input, [1, 3, SUBTYPE_SIZE, SUBTYPE_SIZE]);
    const out = await session.run({ pixels: tensor });
    const logits = Array.from(Object.values(out)[0].data as Float32Array);
    let best = 0;
    for (let i = 1; i < logits.length; i++) if (logits[i]! > logits[best]!) best = i;
    const label = slotMeta.labels[best];
    const confidence = softmaxProb(logits, best);
    log(
      "tag",
      `slot model -> ${label ?? "none"} conf=${confidence.toFixed(2)} [${topLabels(logits, slotMeta.labels)}] (${Date.now() - start}ms)`,
    );
    return label ? { label: label as Slot, confidence } : undefined;
  }

  private async classifySubtype(
    img: RgbaImage,
  ): Promise<{ label: string; fineLabel?: string; confidence: number } | undefined> {
    const start = Date.now();
    log("tag", "subtype model start");
    const session = await this.loadSubtype();
    const input = garmentInput(img, SUBTYPE_SIZE);
    const tensor = new (ort().Tensor)("float32", input, [1, 3, SUBTYPE_SIZE, SUBTYPE_SIZE]);
    const out = await session.run({ pixels: tensor });
    const logits = Array.from(Object.values(out)[0].data as Float32Array);
    const max = Math.max(...logits);
    const exps = logits.map((x) => Math.exp(x - max));
    const sum = exps.reduce((a, b) => a + b, 0);
    let best = 0;
    for (let i = 1; i < logits.length; i++) if (logits[i]! > logits[best]!) best = i;
    const confidence = (exps[best] ?? 0) / sum;
    const label = subtypeMeta.labels[best];
    // T-162: the stored subtype is the ENGINE-compatible string — the model's
    // fine labels are canonical/singular ("sneaker"), but every engine exact-
    // string set (SMART_SHOE "heels"/"loafers", OCCASION_SUBTYPES "sneakers"...)
    // matches the plural v1-era forms. store_as bridges them.
    const stored = label ? subtypeMeta.store_as?.[label] ?? label : undefined;
    // T-162 hierarchical fallback: below the meta's confidence floor, emit the
    // coarse v1-era parent — never worse than the old head's read.
    const floor = subtypeMeta.parent_fallback ?? 0.4;
    const emitted =
      stored && confidence < floor
        ? subtypeMeta.parent_by_label?.[label ?? ""] ?? stored
        : stored;
    log(
      "tag",
      `subtype model -> ${label ?? "none"} conf=${confidence.toFixed(2)} [${topLabels(logits, subtypeMeta.labels)}] (${Date.now() - start}ms)`,
    );
    // T-162 review fix (Onyx PR #89): return BOTH strings — `label` is the
    // emitted engine-compatible value; `fineLabel` is the raw model label the
    // slot_by_label map (and any fine-keyed consumer) must look up by.
    return emitted ? { label: emitted, fineLabel: label ?? undefined, confidence } : undefined;
  }

  async tagWithConfidence(uri: string): Promise<TaggedGarment> {
    const attrs = await this.tag(uri);
    return { attrs, slotConfidence: this.lastSlotConfidence };
  }

  async tag(uri: string): Promise<GarmentAttrs> {
    const start = Date.now();
    this.lastSlotConfidence = 0;
    // T-095 (Onyx review): clear at tag start — a failed tag must never
    // persist the previous garment's embedding into the next save.
    this.lastEmbedding = undefined;
    log("tag", `start ${uri.split("/").pop() ?? uri}`);
    try {
      const loadStart = Date.now();
      const session = await this.load();
      log("tag", `mobileclip ready (${Date.now() - loadStart}ms)`);
      const decodeStart = Date.now();
      const img = await decode(uri);
      log(
        "tag",
        `decoded ${img.width}x${img.height} alpha=${img.hasAlpha} bbox=${img.box ? `${img.box.x0},${img.box.y0} ${img.box.x1},${img.box.y1}` : "full"} (${Date.now() - decodeStart}ms)`,
      );
      // T-161: MobileCLIP input is RAW 0..1 (not ImageNet-normalized).
      const input = clipInput(img, SIZE);
      const tensor = new (ort().Tensor)("float32", input, [1, 3, SIZE, SIZE]);
      const out = await session.run({ pixels: tensor });
      const first = Object.values(out)[0];
      const e = normalize(Array.from(first.data as Float32Array));
      // T-095: persist the 512-d embedding (b64 raw LE float32) for the
      // engine's pair-coherence head — same format the worker stores.
      const ebuf = new Float32Array(e);
      this.lastEmbedding = b64FromBytes(new Uint8Array(ebuf.buffer, ebuf.byteOffset, ebuf.byteLength));
      log("tag", `mobileclip embedding done (${Date.now() - start}ms)`);

      let slot = (applyProbe(e, "slot") ?? zeroShot(e, "slot") ?? "top") as Slot;
      const clipSlot = slot;
      let slotConfidence = 0;
      try {
        const pred = await this.classifySlot(img);
        if (pred) {
          slot = pred.label;
          slotConfidence = pred.confidence;
        }
      } catch (err) {
        logWarn("tag", `slot model unavailable: ${errorText(err)}`);
      }
      this.lastSlotConfidence = slotConfidence;
      log("tag", `slot clip=${clipSlot} final=${slot} conf=${slotConfidence.toFixed(2)}`);
      const color = dominantColor(img);
      // T-112: continuous colorimetry from the same opaque-pixel region.
      const cs = colorimetryFromImage(img, slot);
      log("tag", `colorimetry chroma=${cs.chroma.toFixed(2)} val=${cs.valueScore.toFixed(2)} warm=${cs.warmth.toFixed(2)} neutral=${cs.neutrality.toFixed(2)} vib=${cs.vibrancy.toFixed(2)}`);
      let subtype: string | undefined;
      try {
        const pred = await this.classifySubtype(img);
        if (pred) {
          const mapped = subtypeMeta.slot_by_label[pred.fineLabel ?? pred.label] as Slot | undefined;
          if (mapped && pred.confidence >= 0.7 && slotConfidence < 0.6) {
            log(
              "tag",
              `slot rescue ${slot} -> ${mapped} from subtype=${pred.label} (fine=${pred.fineLabel ?? "?"}) conf=${pred.confidence.toFixed(2)} slotConf=${slotConfidence.toFixed(2)}`,
            );
            slot = mapped;
          }
          if (mapped && mapped === slot && pred.confidence >= 0.6) subtype = pred.label;
        }
      } catch (err) {
        logWarn("tag", `subtype model unavailable: ${errorText(err)}`);
      }
      const formalityLabel = applyProbe(e, "formality") ?? zeroShot(e, "formality") ?? "3";
      let formality = Math.max(1, Math.min(5, parseInt(formalityLabel, 10) || 3));
      if (subtype) {
        // T-230: sets carry BOTH vocabularies — the legacy strings stay for
        // user-corrected items; the v2 head's emitted classes (store_as
        // plurals) join so their nudges fire. Heels/blazer/coat/blouse get
        // the formal nudge the v1 8-class head never emitted.
        const casual = new Set([
          "t-shirt", "tank top", "shorts", "joggers", "sneakers", "running shoes", "sandals",
          "jeans",
        ]);
        const formal = new Set([
          "button-down shirt", "trousers", "dress shoes", "skirt", "dress",
          "heels", "blazer", "coat", "blouse",
        ]);
        if (casual.has(subtype)) formality = Math.min(formality, 2);
        if (formal.has(subtype)) formality = Math.max(formality, 3);
      }
      const pattern = (zeroShot(e, "patterns") ?? "solid") as Pattern;
      const fit = (zeroShot(e, "fits") ?? "regular") as Fit;
      const season = (zeroShot(e, "seasons") ?? "all") as GarmentAttrs["season"];
      const material = (zeroShot(e, "materials") ?? "medium") as GarmentAttrs["material"];
      // T-188/T-192: fabric probe (MobileCLIP 512-d linear head, T-174 GO
      // 0.9477 AUC) is primary. Pure-TS GLCM (T-107, engine fabric.ts) is an
      // OLD-BUNDLE-ONLY path when the probe group is absent — it is NOT a
      // live fallback on probe-miss: below the 0.75 floor the attribute is
      // absent (floor coverage measured by T-192). Existing attrs.fabric
      // schema/consumers/TagEditors unchanged.
      let fabric: GarmentAttrs["fabric"];
      const fabricProbe = applyProbeWithConfidence(e, "fabric");
      if (fabricProbe) {
        if (fabricProbe.label !== "__none__" && fabricProbe.confidence >= 0.75) {
          fabric = {
            class: fabricProbe.label as NonNullable<GarmentAttrs["fabric"]>["class"],
            confidence: fabricProbe.confidence,
          };
          log("tag", `fabric probe ${fabric.class} conf=${fabric.confidence.toFixed(2)}`);
          void bumpFunnel("fabric_probe_pass");
        } else {
          log("tag", `fabric probe below floor: ${fabricProbe.label} conf=${fabricProbe.confidence.toFixed(2)}`);
          void bumpFunnel("fabric_probe_floor");
        }
      } else {
        try {
          const read = classifyFabric(img.data, img.width, img.height);
          if (read && read.class !== "__none__" && read.confidence >= 0.75) {
            fabric = read;
            log("tag", `fabric glcm ${read.class} conf=${read.confidence.toFixed(2)}`);
          } else if (read) {
            log("tag", `fabric glcm below floor: ${read.class} conf=${read.confidence.toFixed(2)}`);
          }
        } catch (err) {
          logWarn("tag", `fabric classifier unavailable: ${errorText(err)}`);
        }
      }

      // T-153 D15: denim wash band on the same pixels — only when the
      // fabric head cleared its floor with class denim (same-gate policy:
      // no independent denim trigger). Absent = legacy no-op in the engine.
      let denim: GarmentAttrs["denim"];
      if (fabric?.class === "denim") {
        try {
          const d = denimRead(img.data, img.width, img.height);
          if (d) {
            denim = d;
            log("tag", `denim wash=${d.wash}`);
          }
        } catch (err) {
          logWarn("tag", `denim read unavailable: ${errorText(err)}`);
        }
      }

      log(
        "tag",
        `done ${Date.now() - start}ms slot=${slot} subtype=${subtype ?? "-"} color=${color} formality=${formality} pattern=${pattern} fit=${fit} season=${season}`,
      );
      return {
        slot,
        colors: [color],
        pattern,
        fit,
        chroma: cs.chroma,
        valueScore: cs.valueScore,
        warmth: cs.warmth,
        neutrality: cs.neutrality,
        vibrancy: cs.vibrancy,
        formality,
        season,
        material,
        fabric,
        denim,
        subtype,
      };
    } catch (e) {
      this.lastSlotConfidence = 0;
      this.lastEmbedding = undefined;
      logError("tag", `FAILED, mock fallback: ${errorText(e)}`);
      return mockTagger.tag(uri);
    }
  }
}

export function createOnnxTagger(): VisionTagger {
  return new OnnxTagger();
}
