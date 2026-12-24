/**
 * On-device garment cutout: U²-Net-p salient-object mask → transparent PNG.
 * The tagger reads the PNG's alpha, crops to the garment, and composites it on
 * white before classification — no bed/floor pixels and no grey canvas.
 *
 * Photos are normalized to a 1024px JPEG with expo-image-manipulator first:
 * it bakes EXIF rotation, converts any source format to JPEG, and keeps the
 * pure-JS decode/composite/encode steps small enough for a phone.
 */
import { Asset } from "expo-asset";
import { Directory, File, Paths } from "expo-file-system";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import jpeg from "jpeg-js";
import type { InferenceSession } from "onnxruntime-react-native";
import {
  bytesToBase64,
  cleanMask,
  gridStats,
  isoperimetricRatio,
  maskQuality,
} from "@styleme/engine";
import { decodePngRgba, encodePngRgba } from "./png";
import { errorText, log, logWarn, withTimeout } from "./pipeline-log";

type OrtModule = typeof import("onnxruntime-react-native");
let ortModule: OrtModule | null = null;
function ort(): OrtModule {
  if (!ortModule) ortModule = require("onnxruntime-react-native") as OrtModule;
  return ortModule;
}

const SEG_SIZE = 320;
const WORK_MAX = 1024;
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];
const READ_TIMEOUT = 30_000;
const SESSION_TIMEOUT = 120_000;
const INFERENCE_TIMEOUT = 120_000;
const WRITE_TIMEOUT = 30_000;

export interface SilhouetteProfile {
  /** Mask fill within its bbox: puffer ≈0.9, woven shirt ≈0.4 — bulk proxy. */
  fill: number;
  /** Mask bbox aspect (h/w) — length-class proxy within a slot. */
  aspect: number;
  /** Narrowest-row position ÷ mask height; null = no waist break. */
  waistAt: number | null;
  /** Widths at 25/50/75% of mask height ÷ max width — shape-class proxy. */
  widths: [number, number, number];
  /** T-148 D8: mask area as a fraction of the full frame (0..1). */
  coverage: number;
}

export interface CutoutResult {
  /** Transparent PNG for the wardrobe card and the tagger. */
  cutoutUri: string;
  /** Fraction of pixels the mask kept. */
  coverage: number;
  /** True when the mask was applied; false = full photo fallback (T-089). */
  usedMask: boolean;
  /** Width/height profile of the mask (T-115); null when the mask was unusable. */
  silhouette: SilhouetteProfile | null;
  /** T-155: true when the mask was too fragmented to trust (gate → fallback). */
  fragmented: boolean;
  /** T-155: continuous 0..1 mask quality score (1 = clean compact garment). */
  qualityScore: number;
  /**
   * T-168a: binary mask on the model's 320x320 grid (1 = kept) — the working
   * surface for the freehand editor (T-168b); null on the fallback path (no
   * mask to edit). Edit on this grid, `resizeMask` to full res on save.
   */
  editMask: Uint8Array | null;
  /**
   * T-168a: u2netp confidence map, 320x320, per-image min-max normalized
   * (0..1). Edge-snap input for the freehand editor (T-168b); null on the
   * fallback path.
   */
  probMap: Float32Array | null;
}

let sessionPromise: Promise<InferenceSession> | null = null;

function loadSession(): Promise<InferenceSession> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      log("cutout", "loading u2netp model");
      const asset = Asset.fromModule(require("../../assets/vision/u2netp.onnx"));
      await asset.downloadAsync();
      const path = (asset.localUri ?? asset.uri).replace(/^file:\/\//, "");
      log("cutout", `u2netp asset ready (${path.split("/").pop() ?? path})`);
      return ort().InferenceSession.create(path, { executionProviders: ["cpu"] });
    })().catch((err) => {
      sessionPromise = null;
      throw err;
    });
  }
  return sessionPromise;
}

function shortUri(uri: string): string {
  return uri.split("/").slice(-2).join("/");
}

function cutoutDir(): Directory {
  const dir = new Directory(Paths.document, "cutouts");
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

async function writeBytes(name: string, bytes: Uint8Array): Promise<void> {
  const file = new File(cutoutDir(), name);
  await file.write(bytes);
}

async function prepare(uri: string): Promise<{
  data: Uint8Array;
  width: number;
  height: number;
}> {
  const start = Date.now();
  let readUri = uri;
  let temp: File | null = null;

  try {
    const prepared = await withTimeout(
      manipulateAsync(
        uri,
        [{ resize: { width: WORK_MAX } }],
        { compress: 0.92, format: SaveFormat.JPEG },
      ),
      45_000,
      "prepare image",
    );
    readUri = prepared.uri;
    temp = new File(prepared.uri);
    log("cutout", `prepared ${prepared.width}x${prepared.height} (${Date.now() - start}ms)`);
  } catch (err) {
    logWarn("cutout", `prepare failed, decoding original: ${errorText(err)}`);
  }

  try {
    const bytes = await withTimeout(
      Promise.resolve().then(() => new File(readUri).bytes()),
      READ_TIMEOUT,
      "read image",
    );
    const raw = jpeg.decode(bytes, { useTArray: true, maxMemoryUsageInMB: 1024 });
    log(
      "cutout",
      `decoded ${raw.width}x${raw.height} ${Math.round(bytes.length / 1024)}KB (${Date.now() - start}ms)`,
    );
    return { data: raw.data as Uint8Array, width: raw.width, height: raw.height };
  } finally {
    if (temp) {
      try {
        temp.delete();
      } catch {
        // Cache file cleanup is best-effort.
      }
    }
  }
}

/**
 * T-289: the exact image the mask editor must display. Same manipulateAsync
 * resize/EXIF-bake as `prepare()` uses at save time, so the editor's touch
 * coordinates and the recomposited pixels share one orientation and aspect.
 */
export async function prepareEditPhoto(uri: string): Promise<string> {
  try {
    const prepared = await withTimeout(
      manipulateAsync(
        uri,
        [{ resize: { width: WORK_MAX } }],
        { compress: 0.92, format: SaveFormat.JPEG },
      ),
      45_000,
      "prepare edit photo",
    );
    return prepared.uri;
  } catch (err) {
    logWarn("cutout", `prepare edit photo failed, using original: ${errorText(err)}`);
    return uri;
  }
}

/**
 * Nearest-neighbor upsample of the 320x320 model grid to full resolution.
 * Exported for T-168a: the freehand edit path resizes the user-edited 320x320
 * grid with the exact same op the model path uses (identical cutout semantics).
 */
export function resizeMask(mask: Float32Array, size: number, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const sy = Math.min(size - 1, Math.floor((y * size) / h));
    for (let x = 0; x < w; x++) {
      const sx = Math.min(size - 1, Math.floor((x * size) / w));
      out[y * w + x] = mask[sy * size + sx] ?? 0;
    }
  }
  return out;
}

/**
 * T-168a: full-res mask -> measured cutout fields. Shared by the model path
 * (segmentGarment) and the freehand edit path (T-168b/c: edited 320x320 grid
 * -> resizeMask -> here), so the edit save can't drift from the model
 * semantics (coverage/silhouette/quality computed by the same pass).
 */
function maskStats(
  mask: Float32Array,
  width: number,
  height: number,
  keptComponents: number,
  keptArea: number,
  primaryArea: number,
): {
  coverage: number;
  bbox: string;
  silhouette: SilhouetteProfile | null;
  fragmented: boolean;
  qualityScore: number;
} {
  let kept = 0;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if ((mask[y * width + x] ?? 0) > 0.5) {
        kept++;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  const coverage = kept / mask.length;
  const bbox = maxX >= 0 ? `${minX},${minY} ${maxX},${maxY}` : "none";

  // T-155 (D20) runtime cutout quality gate: fragmented masks (many detached
  // blobs or a minority primary component — T-140 thresholds) or extreme
  // boundary roughness must not feed cutouts or dimensions.
  const iso = isoperimetricRatio(mask, width, height);
  const primaryShare = keptArea > 0 ? primaryArea / keptArea : 0;
  const mq = maskQuality({
    coverage,
    keptComponents,
    primaryShare,
    isoperimetric: iso,
  });

  // T-115: silhouette profile from the same kept-pixel pass — one classical
  // primitive serving volume (fill), length (aspect), waist and shape.
  let silhouette: SilhouetteProfile | null = null;
  if (kept > 0 && maxX >= minX && maxY >= minY) {
    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const bboxArea = bw * bh;
    const rowWidths = new Int32Array(bh);
    for (let y = minY; y <= maxY; y++) {
      let rowKept = 0;
      const rowOff = y * width;
      for (let x = minX; x <= maxX; x++) {
        if ((mask[rowOff + x] ?? 0) > 0.5) rowKept++;
      }
      rowWidths[y - minY] = rowKept;
    }
    let maxRow = 0;
    for (let i = 0; i < bh; i++) maxRow = Math.max(maxRow, rowWidths[i] ?? 0);
    const at = (frac: number): number => {
      const idx = Math.min(bh - 1, Math.floor(frac * bh));
      return maxRow > 0 ? (rowWidths[idx] ?? 0) / maxRow : 0;
    };
    let waistAt: number | null = null;
    if (maxRow > 0 && bh >= 8) {
      let minIdx = 0;
      let minVal = maxRow;
      // A real waist break sits in the middle band, not at the extremes.
      for (let i = Math.floor(bh * 0.15); i < Math.ceil(bh * 0.85); i++) {
        const v = rowWidths[i] ?? 0;
        if (v < minVal) {
          minVal = v;
          minIdx = i;
        }
      }
      if (minVal < maxRow * 0.9) waistAt = minIdx / (bh - 1 || 1);
    }
    silhouette = {
      fill: Math.min(1, kept / Math.max(1, bboxArea)),
      // T-117: clamp to the schema bound (max 10) — tall/thin masks (scarf,
      // belt) can exceed it and would fail GarmentSchema validation on sync.
      aspect: Math.min(10, Math.round((bh / Math.max(1, bw)) * 100) / 100),
      waistAt: waistAt === null ? null : Math.round(waistAt * 100) / 100,
      widths: [at(0.25), at(0.5), at(0.75)].map((v) => Math.round(v * 100) / 100) as [number, number, number],
      // T-148 D8: mask area fraction of the full frame (coverage/length proxy).
      coverage: Math.round((kept / Math.max(1, width * height)) * 100) / 100,
    };
    log(
      "cutout",
      `silhouette fill=${silhouette.fill.toFixed(2)} aspect=${silhouette.aspect} waist=${silhouette.waistAt ?? "-"} w=[${silhouette.widths.join(",")}] cov=${silhouette.coverage}`,
    );
  }
  log(
    "cutout",
    `bbox=${bbox} quality score=${mq.score.toFixed(2)} fragmented=${mq.fragmented} comps=${keptComponents} primaryShare=${primaryShare.toFixed(3)} iso=${iso.toFixed(4)}`,
  );
  return { coverage, bbox, silhouette, fragmented: mq.fragmented, qualityScore: mq.score };
}

/**
 * T-168a: composite the full-res mask over the decoded photo and write the
 * transparent-PNG cutout (null mask = full-frame fallback, T-089). Shared by
 * the model path and the freehand edit save.
 */
async function buildCutout(
  data: Uint8Array,
  width: number,
  height: number,
  mask: Float32Array | null,
  id: string,
): Promise<string> {
  const composite = Date.now();
  const cutout = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const si = i * 4;
    const alpha = mask ? Math.max(0, Math.min(1, mask[i] ?? 0)) : 1;
    cutout[si] = data[si] ?? 0;
    cutout[si + 1] = data[si + 1] ?? 0;
    cutout[si + 2] = data[si + 2] ?? 0;
    cutout[si + 3] = Math.round(alpha * 255);
  }
  log("cutout", `composite ${width}x${height} (${Date.now() - composite}ms)`);

  const dir = cutoutDir();
  const cutoutUri = new File(dir, `${id}.png`).uri;

  const pngStart = Date.now();
  const png = encodePngRgba(cutout, width, height);
  log("cutout", `png encoded ${Math.round(png.length / 1024)}KB (${Date.now() - pngStart}ms)`);

  const writePngStart = Date.now();
  await withTimeout(writeBytes(`${id}.png`, png), WRITE_TIMEOUT, "write cutout png");
  log("cutout", `png written (${Date.now() - writePngStart}ms) ${shortUri(cutoutUri)}`);
  return cutoutUri;
}

export interface EditComposited {
  /** New transparent PNG cutout (same id as the model's — overwrite). */
  cutoutUri: string;
  /** Fraction of pixels the edited mask kept. */
  coverage: number;
  silhouette: SilhouetteProfile | null;
  /** T-155 gate on the edited mask (consumers may still show a gate note). */
  fragmented: boolean;
  qualityScore: number;
  /** Prepared (≤1024px) photo dimensions the mask was applied to. */
  width: number;
  height: number;
}

/**
 * T-168b: freehand edit save path. Upsamples the user-edited 320x320 grid
 * with the model path's exact resizeMask op and runs the shared maskStats
 * pass, so edit-save semantics can't drift from the model semantics
 * (coverage/silhouette/quality computed identically). User edits are
 * authoritative — no cleanMask rejection here.
 */
export async function recompositeFromMask(uri: string, grid: Uint8Array, id: string): Promise<EditComposited> {
  const start = Date.now();
  const img = await prepare(uri);
  const { data, width, height } = img;

  const plane = SEG_SIZE * SEG_SIZE;
  if (grid.length !== plane) {
    throw new Error(`edit grid is ${grid.length} cells, expected ${plane}`);
  }
  const gridF = new Float32Array(plane);
  for (let i = 0; i < plane; i++) gridF[i] = grid[i] ?? 0;
  const full = resizeMask(gridF, SEG_SIZE, width, height);

  // Component census on the 320² grid — same space cleanMask counts in, so
  // maskStats' fragmentation inputs stay comparable with the model path.
  const gs = gridStats(grid, SEG_SIZE);
  const st = maskStats(full, width, height, gs.keptComponents, gs.keptArea, gs.primaryArea);
  if (st.coverage <= 0) {
    throw new Error("The cutout is empty — undo your last strokes and try again.");
  }

  const cutoutUri = await buildCutout(data, width, height, full, id);
  log("cutout", `edit re-composite ${id} done (${Date.now() - start}ms) cov=${st.coverage.toFixed(3)}`);
  return {
    cutoutUri,
    coverage: st.coverage,
    silhouette: st.silhouette,
    fragmented: st.fragmented,
    qualityScore: st.qualityScore,
    width,
    height,
  };
}

/**
 * T-168c: preview source for a cutout that was overwritten IN PLACE.
 *
 * `recompositeFromMask` rewrites cutouts/<id>.png, so the URI string the
 * review card's Image holds is unchanged — and RN Image does not reload a
 * file:// URI it has seen. The data: URI below is a fresh string every
 * edit, so the preview always shows the post-edit pixels. It is downscaled
 * (nearest neighbour, the same sampling op as the model path) to the
 * preview's scale: the stored-deflate PNG is uncompressed, so payload
 * tracks pixel count — 512² RGBA ≈ 1 MB → ~1.4 MB base64, one payload per
 * edit (edits are rare by design; the wardrobe still reads the full-res
 * file by path).
 */
export async function cutoutPreviewDataUri(uri: string, maxDim = 512): Promise<string> {
  const bytes = await withTimeout(
    Promise.resolve().then(() => new File(uri).bytes()),
    READ_TIMEOUT,
    "read cutout for preview",
  );
  const png = decodePngRgba(bytes);
  const scale = Math.min(1, maxDim / Math.max(png.width, png.height));
  const w = Math.max(1, Math.round(png.width * scale));
  const h = Math.max(1, Math.round(png.height * scale));
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const sy = Math.min(png.height - 1, Math.floor((y * png.height) / h));
    for (let x = 0; x < w; x++) {
      const sx = Math.min(png.width - 1, Math.floor((x * png.width) / w));
      const si = (sy * png.width + sx) * 4;
      const di = (y * w + x) * 4;
      out[di] = png.data[si];
      out[di + 1] = png.data[si + 1];
      out[di + 2] = png.data[si + 2];
      out[di + 3] = png.data[si + 3];
    }
  }
  return `data:image/png;base64,${bytesToBase64(encodePngRgba(out, w, h))}`;
}

export async function segmentGarment(uri: string, id: string): Promise<CutoutResult> {
  const start = Date.now();
  log("cutout", `start ${id} src=${shortUri(uri)}`);

  const img = await prepare(uri);
  const { data, width, height } = img;

  const preprocess = Date.now();
  const small = new Float32Array(3 * SEG_SIZE * SEG_SIZE);
  const plane = SEG_SIZE * SEG_SIZE;
  for (let y = 0; y < SEG_SIZE; y++) {
    const sy = Math.min(height - 1, Math.floor((y * height) / SEG_SIZE));
    for (let x = 0; x < SEG_SIZE; x++) {
      const sx = Math.min(width - 1, Math.floor((x * width) / SEG_SIZE));
      const si = (sy * width + sx) * 4;
      const di = y * SEG_SIZE + x;
      small[di] = ((data[si] ?? 0) / 255 - MEAN[0]!) / STD[0]!;
      small[plane + di] = ((data[si + 1] ?? 0) / 255 - MEAN[1]!) / STD[1]!;
      small[2 * plane + di] = ((data[si + 2] ?? 0) / 255 - MEAN[2]!) / STD[2]!;
    }
  }
  log("cutout", `preprocess ${width}x${height} -> ${SEG_SIZE} (${Date.now() - preprocess}ms)`);

  const session = await withTimeout(loadSession(), SESSION_TIMEOUT, "load segmentation model");
  const tensor = new (ort().Tensor)("float32", small, [1, 3, SEG_SIZE, SEG_SIZE]);
  const inference = Date.now();
  log("cutout", "running u2netp...");
  const out = await withTimeout(
    session.run({ "input.1": tensor }),
    INFERENCE_TIMEOUT,
    "u2netp inference",
  );
  const first = Object.values(out)[0];
  const raw = first?.data as Float32Array | undefined;
  if (!raw || raw.length !== plane) {
    throw new Error(`u2netp returned an unexpected mask (${raw?.length ?? "none"} values)`);
  }
  log("cutout", `u2netp inference done (${Date.now() - inference}ms)`);

  let min = Infinity;
  let max = -Infinity;
  for (const v of raw) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = max - min || 1;
  const norm = new Float32Array(plane);
  for (let i = 0; i < plane; i++) norm[i] = ((raw[i] ?? 0) - min) / span;

  const cleaned = cleanMask(norm, SEG_SIZE, SEG_SIZE);
  log(
    "cutout",
    `mask cleanup kept=${cleaned.keptArea}/${SEG_SIZE * SEG_SIZE} components=${cleaned.keptComponents} primary=${cleaned.primaryArea}`,
  );
  const mask = resizeMask(cleaned.mask, SEG_SIZE, width, height);
  const st = maskStats(mask, width, height, cleaned.keptComponents, cleaned.keptArea, cleaned.primaryArea);
  log("cutout", `mask min=${min.toFixed(2)} max=${max.toFixed(2)} cov=${st.coverage.toFixed(3)}`);

  // Bad mask (whole frame, almost nothing, or fragmented): keep the original as fallback.
  const useMask = st.coverage > 0.03 && st.coverage < 0.92 && !st.fragmented;

  const cutoutUri = await buildCutout(data, width, height, useMask ? mask : null, id);
  log("cutout", `done ${id} total=${Date.now() - start}ms cov=${st.coverage.toFixed(3)} useMask=${useMask}`);

  // T-168a: editor artifacts on the model's 320x320 grid — the freehand
  // editor (T-168b) edits editMask and resizes it with resizeMask on save;
  // probMap drives edge snap. T-209: on the fallback path still return an
  // editable full-frame mask (all kept, zero prob map) so the user can
  // manually erase the background instead of being stuck with the full photo.
  let editMask: Uint8Array;
  if (useMask) {
    editMask = new Uint8Array(plane);
    for (let i = 0; i < plane; i++) {
      editMask[i] = (cleaned.mask[i] ?? 0) > 0.5 ? 1 : 0;
    }
  } else {
    editMask = new Uint8Array(plane).fill(1);
  }

  return {
    cutoutUri,
    coverage: st.coverage,
    usedMask: useMask,
    silhouette: useMask ? st.silhouette : null,
    fragmented: st.fragmented,
    qualityScore: st.qualityScore,
    editMask,
    probMap: useMask ? norm : new Float32Array(plane),
  };
}
