/**
 * T-168b: freehand cutout editor.
 *
 * The 320×320 mask grid (model's own probability-grid space) is the single
 * source of truth: every stroke mutates it, the preview re-renders it as an
 * Alpha_8 layer that punches the "kept" region out of a dimmed overlay, and
 * save upsamples it through the model path's exact resizeMask op
 * (recompositeFromMask) so edit-save semantics can't drift.
 *
 * Interaction: 1-finger = brush (or pan in Pan mode), 2-finger pinch = zoom
 * 1×–4× around the focal point. Magnetic edge snap (engine `snapToEdge`)
 * pulls a stamp to the nearest u2netp edge pixel within SNAP_RADIUS.
 *
 * Pure grid logic (strokes, edge set, snap, undo, components) lives in
 * @styleme/engine/mask-editor — this file is the thin Skia/gesture layer.
 */
import { useCallback, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  AlphaType,
  Canvas,
  ColorType,
  Group,
  Image as SkiaImage,
  Rect,
  Skia,
  useCanvasSize,
  useImage,
} from "@shopify/react-native-skia";
import type { SkImage } from "@shopify/react-native-skia";
import {
  BRUSH_L,
  BRUSH_M,
  BRUSH_S,
  MASK_EDITOR_SIZE,
  SNAP_RADIUS,
  buildEdgeSet,
  snapToEdge,
  stampStroke,
  UndoStack,
  type SnapPoint,
} from "@styleme/engine";
import {
  recompositeFromMask,
  type EditComposited,
} from "@/lib/segment";
import { packMaskPngB64, packProbPngB64 } from "@/lib/mask-pack";
import { enqueueMaskEdit } from "@/lib/sync-queue";
import { Btn, Caption, Chip, Screen } from "@/components/ui";
import { space } from "@styleme/design";
import { useTheme } from "@/lib/theme";
import { errorText, logWarn } from "@/lib/pipeline-log";

const SIZE = MASK_EDITOR_SIZE;
const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
/** Hold before Peek engages (ms) — a deliberate compare, not a tap accident. */
const PEEK_MS = 350;
/** T-289: canvas-dp slop outside the fitted photo that still paints its border. */
const EDGE_SLOP = 48;

export interface MaskEditorResult extends EditComposited {
  /** The edited 320² grid; the caller owns it (do not mutate after onDone). */
  grid: Uint8Array;
  /** Touch-down strokes that changed at least one cell. */
  nStrokes: number;
  /** Time in the editor, ms — the <10 s acceptance number (funnel, T-168c). */
  durationMs: number;
  /** Stamps magnetically pulled to an edge (snap quality signal, T-168c). */
  snapPulls: number;
}

interface MaskEditorProps {
  /** Full photo (prepared ≤1024 dims) — canvas background and source. */
  photoUri: string;
  /** Pre-edit cutout — the hold-to-compare reference. */
  cutoutUri: string;
  /** Model's 320² binary mask (1 = kept). */
  editMask: Uint8Array;
  /** u2netp 320² confidence map (per-image min-max normalized). */
  probMap: Float32Array;
  /** Draft id — the recomposited PNG overwrites cutouts/<id>.png. */
  id: string;
  /** Initial polarity (plan §3: fragmented → add, busy background → erase). */
  initialMode?: "add" | "erase";
  onDone: (result: MaskEditorResult) => void;
  onCancel: () => void;
}

/** Keep the image rect inside the canvas along one axis. */
function clampOffset(off: number, dim: number, img: number): number {
  if (img <= dim) return (dim - img) / 2; // centered, no pan while fitted
  return Math.min(0, Math.max(dim - img, off));
}

export function MaskEditor({
  photoUri,
  cutoutUri,
  editMask,
  probMap,
  id,
  initialMode = "add",
  onDone,
  onCancel,
}: MaskEditorProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const photo = useImage(photoUri);
  const peekImg = useImage(cutoutUri);
  const { ref: canvasRef, size: canvas } = useCanvasSize();

  // Single source of truth: the working 320² grid. The ref is the mutable
  // stroke buffer (in-place stamping at touch frequency, no state churn);
  // gridSnap is the published copy the render reads, refreshed after every
  // changed stroke and undo.
  const [initGrid] = useState(() => editMask.slice());
  // T-168b typecheck: undoStack yields Uint8Array<ArrayBufferLike>; keep the
  // ref generic-compatible (TS 5.7 typed-array generics).
  const gridRef = useRef<Uint8Array<ArrayBufferLike>>(initGrid);
  const [gridSnap, setGridSnap] = useState<Uint8Array>(editMask);

  const [mode, setMode] = useState<0 | 1>(initialMode === "erase" ? 0 : 1);
  const [brush, setBrush] = useState<"s" | "m" | "l">("m");
  const [tool, setTool] = useState<"brush" | "hand">("brush");
  const [snapOn, setSnapOn] = useState(true);
  const [peeking, setPeeking] = useState(false);
  const [saving, setSaving] = useState(false);
  // T-280: synchronous re-entry guard — Btn loading is state-async, so a
  // same-frame double-tap could otherwise recomposite + enqueue twice.
  const savingRef = useRef(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Zoom/pan viewport: scale around the contain-fit rect + offsets.
  const [view, setView] = useState({ scale: 1, ox: 0, oy: 0 });

  const [undoStack] = useState(() => new UndoStack());
  const [canUndo, setCanUndo] = useState(false);
  const strokeRef = useRef({ active: false, lastX: 0, lastY: 0, changed: false, n: 0 });
  const snapPullsRef = useRef(0);
  const [startTime] = useState(() => Date.now());
  const pinchBase = useRef<{
    dist: number;
    midX: number;
    midY: number;
    scale: number;
    ox: number;
    oy: number;
  } | null>(null);
  const panBase = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const peekTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Edge set precomputed once per photo (102k px — milliseconds).
  const edges = useMemo(() => buildEdgeSet(probMap, SIZE).edges, [probMap]);

  // --- viewport math ------------------------------------------------------
  const cw = canvas.width;
  const ch = canvas.height;
  const pw = photo ? photo.width() : 0;
  const ph = photo ? photo.height() : 0;
  const contain =
    cw > 0 && ch > 0 && pw > 0 && ph > 0 ? Math.min(cw / pw, ch / ph) : 0;
  const baseW = pw * contain;
  const baseH = ph * contain;
  const imgW = baseW * view.scale;
  const imgH = baseH * view.scale;
  const rx = clampOffset((cw - imgW) / 2 + view.ox, cw, imgW);
  const ry = clampOffset((ch - imgH) / 2 + view.oy, ch, imgH);

  // --- mask layer (320² grid → Alpha_8 Skia image) -------------------------
  const maskImage = useMemo<SkImage | null>(() => {
    const g = gridSnap;
    const bytes = new Uint8Array(SIZE * SIZE);
    for (let i = 0; i < bytes.length; i++) bytes[i] = g[i] === 1 ? 255 : 0;
    const data = Skia.Data.fromBytes(bytes);
    const info = {
      alphaType: AlphaType.Unpremul,
      colorType: ColorType.Alpha_8,
      width: SIZE,
      height: SIZE,
    };
    return Skia.Image.MakeImage(info, data, SIZE);
  }, [gridSnap]);

  /** Publish the mutable stroke buffer to the render (new array → memo hit). */
  const publish = useCallback(() => {
    setGridSnap(gridRef.current.slice());
  }, []);

  // --- painting -------------------------------------------------------------
  const brushRadius = useCallback((): number => {
    const preset = brush === "s" ? BRUSH_S : brush === "l" ? BRUSH_L : BRUSH_M;
    // Presets are grid px at zoom 1×; dividing keeps a constant on-screen
    // brush size (zoom in → finer strokes in image space).
    return Math.max(1, preset / view.scale);
  }, [brush, view.scale]);

  const toGrid = useCallback(
    (px: number, py: number): SnapPoint | null => {
      if (imgW <= 0 || imgH <= 0) return null;
      const dx = px - rx;
      const dy = py - ry;
      // T-289: allow touches slightly outside the fitted photo and clamp to
      // its bounds — a finger erasing a cutout border naturally sits on/just
      // outside the edge, and dropping those points left the border unpainted.
      if (dx < -EDGE_SLOP || dx > imgW + EDGE_SLOP || dy < -EDGE_SLOP || dy > imgH + EDGE_SLOP) {
        return null;
      }
      const lx = Math.min(1, Math.max(0, dx / imgW));
      const ly = Math.min(1, Math.max(0, dy / imgH));
      return { x: lx * (SIZE - 1), y: ly * (SIZE - 1) };
    },
    [imgW, imgH, rx, ry],
  );

  const paintTo = useCallback(
    (p: SnapPoint) => {
      const s = strokeRef.current;
      let cx = p.x;
      let cy = p.y;
      if (snapOn) {
        const hit = snapToEdge(edges, SIZE, p.x, p.y, SNAP_RADIUS);
        if (hit) {
          cx = hit.x;
          cy = hit.y;
          snapPullsRef.current += 1;
        }
      }
      const n = stampStroke(gridRef.current, SIZE, s.lastX, s.lastY, cx, cy, brushRadius(), mode);
      if (n > 0) {
        s.changed = true;
        // T-236: the stroke count increments once per stroke in endStroke —
        // not per changed stamp here (that made nStrokes a session-cumulative
        // segment count, mislabeling the T-168d flywheel).
        publish();
      }
    },
    [edges, mode, snapOn, brushRadius, publish],
  );

  // --- touch handling (RN responder — T-209: no native gesture dependency) ---
  const endStroke = useCallback(() => {
    const s = strokeRef.current;
    if (!s.active) return;
    s.active = false;
    // T-236: count the STROKE, not the segments — the docstring's semantics
    // ("touch-down strokes that changed ≥1 cell") and the flywheel's
    // edit-effort analysis both want true stroke counts; per-stamp
    // increments scaled with stroke length and touch frequency.
    if (s.changed) s.n += 1;
    else undoStack.pop(); // no-op stroke → drop the snapshot
    setCanUndo(undoStack.size > 0);
  }, [undoStack]);

  const beginPinch = (e: GestureResponderEvent) => {
    const touches = e.nativeEvent.touches;
    if (touches.length < 2) return;
    const a = touches[0]!;
    const b = touches[1]!;
    endStroke();
    panBase.current = null;
    const dist = Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
    pinchBase.current = {
      dist: Math.max(1, dist),
      midX: ((a.locationX ?? a.pageX) + (b.locationX ?? b.pageX)) / 2,
      midY: ((a.locationY ?? a.pageY) + (b.locationY ?? b.pageY)) / 2,
      scale: view.scale,
      ox: view.ox,
      oy: view.oy,
    };
  };

  const updatePinch = (e: GestureResponderEvent) => {
    const touches = e.nativeEvent.touches;
    const b = pinchBase.current;
    if (!b || touches.length < 2) return;
    const a = touches[0]!;
    const c = touches[1]!;
    const dist = Math.hypot(a.pageX - c.pageX, a.pageY - c.pageY);
    const midX = ((a.locationX ?? a.pageX) + (c.locationX ?? c.pageX)) / 2;
    const midY = ((a.locationY ?? a.pageY) + (c.locationY ?? c.pageY)) / 2;
    const ns = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, b.scale * (dist / b.dist)));
    const k = ns / b.scale;
    const rect0x = (cw - baseW * b.scale) / 2 + b.ox;
    const rect0y = (ch - baseH * b.scale) / 2 + b.oy;
    setView({
      scale: ns,
      ox: (midX - rect0x) * (1 - k),
      oy: (midY - rect0y) * (1 - k),
    });
  };

  const onGrant = (e: GestureResponderEvent) => {
    if (e.nativeEvent.touches.length >= 2) {
      beginPinch(e);
      return;
    }
    const px = e.nativeEvent.locationX;
    const py = e.nativeEvent.locationY;
    if (tool === "hand") {
      panBase.current = { x: px, y: py, ox: view.ox, oy: view.oy };
      return;
    }
    const p = toGrid(px, py);
    if (!p) return;
    undoStack.push(gridRef.current.slice());
    const s = strokeRef.current;
    s.active = true;
    s.lastX = p.x;
    s.lastY = p.y;
    s.changed = false;
    paintTo(p);
  };

  const onMove = (e: GestureResponderEvent) => {
    if (e.nativeEvent.touches.length >= 2) {
      if (!pinchBase.current) beginPinch(e);
      else updatePinch(e);
      return;
    }
    pinchBase.current = null;
    const px = e.nativeEvent.locationX;
    const py = e.nativeEvent.locationY;
    if (tool === "hand") {
      const b = panBase.current;
      if (!b) return;
      setView((v) => ({ ...v, ox: b.ox + (px - b.x), oy: b.oy + (py - b.y) }));
      return;
    }
    if (!strokeRef.current.active) return;
    const p = toGrid(px, py);
    if (!p) return;
    paintTo(p);
    // Track the finger (not the snapped point) so connector segments stay
    // continuous under magnetic pull.
    strokeRef.current.lastX = p.x;
    strokeRef.current.lastY = p.y;
  };

  const onEnd = () => {
    pinchBase.current = null;
    panBase.current = null;
    endStroke();
  };

  // --- actions ----------------------------------------------------------------
  const undo = useCallback(() => {
    const g = undoStack.pop();
    setCanUndo(undoStack.size > 0);
    if (!g) return;
    gridRef.current = g;
    publish();
  }, [undoStack, publish]);

  const save = useCallback(async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      const out = await recompositeFromMask(photoUri, gridRef.current, id);
      // T-168d: flywheel — queue the (model prob grid, user mask) pair.
      // Masks only, never photo pixels. Best-effort: a packing/enqueue
      // failure never blocks the user's save (the queue is the retry
      // mechanism for the delivery leg; the edit itself already landed).
      try {
        await enqueueMaskEdit({
          imageId: id,
          probB64: packProbPngB64(probMap),
          maskB64: packMaskPngB64(gridRef.current),
          nStrokes: strokeRef.current.n,
          editMs: Date.now() - startTime,
          source: "t168_freehand",
          ts: Date.now(),
        });
      } catch (err) {
        logWarn("mask-edit", `flywheel enqueue failed: ${errorText(err)}`);
      }
      onDone({
        ...out,
        grid: gridRef.current,
        nStrokes: strokeRef.current.n,
        durationMs: Date.now() - startTime,
        snapPulls: snapPullsRef.current,
      });
    } catch (err) {
      setSaveError(errorText(err));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, [photoUri, id, onDone, startTime, probMap]);

  const peekIn = useCallback(() => {
    peekTimer.current = setTimeout(() => setPeeking(true), PEEK_MS);
  }, []);
  const peekOut = useCallback(() => {
    if (peekTimer.current) clearTimeout(peekTimer.current);
    peekTimer.current = null;
    setPeeking(false);
  }, []);

  // --- render ------------------------------------------------------------------
  const hint = peeking
    ? "Original cutout — release to keep editing."
    : tool === "hand"
      ? "Drag to pan, pinch to zoom. Switch back to Brush to paint."
      : mode === 1
        ? "Paint to ADD to the cutout. Pinch to zoom, hold Peek to compare."
        : "Paint to ERASE from the cutout. Pinch to zoom, hold Peek to compare.";

  return (
    <Screen>
      {/* Toolbar: polarity + brush size on row 1, tool/snap/undo on row 2. */}
      <View
        style={[
          s.toolbar,
          { backgroundColor: t.surface, borderBottomColor: t.line },
        ]}>
        <View style={s.row}>
          <Chip label="Add" selected={mode === 1} onPress={() => setMode(1)} />
          <Chip label="Erase" selected={mode === 0} onPress={() => setMode(0)} />
          <Chip label="S" selected={brush === "s"} onPress={() => setBrush("s")} />
          <Chip label="M" selected={brush === "m"} onPress={() => setBrush("m")} />
          <Chip label="L" selected={brush === "l"} onPress={() => setBrush("l")} />
        </View>
        <View style={s.row}>
          <Chip label="Brush" selected={tool === "brush"} onPress={() => setTool("brush")} />
          <Chip label="Pan" selected={tool === "hand"} onPress={() => setTool("hand")} />
          <Chip
            label={snapOn ? "Snap on" : "Snap off"}
            selected={snapOn}
            onPress={() => setSnapOn((v) => !v)}
          />
          <Chip label="Undo" selected={canUndo} onPress={undo} />
          <Text style={[s.zoomLabel, { color: t.inkFaint }]}>
            {view.scale.toFixed(1)}×
          </Text>
        </View>
      </View>

      <View style={s.canvasWrap}>
        <Canvas ref={canvasRef} style={s.canvas}>
            {photo ? (
              <SkiaImage image={photo} x={rx} y={ry} width={imgW} height={imgH} />
            ) : null}
            {/* Dim the frame, then punch the kept region out of the dim —
                photo + mask as an alpha hole (plan §5). The Group isolates
                the DstOut blend so it erases the dim, never the photo. */}
            {maskImage && !peeking ? (
              <Group>
                <Rect x={0} y={0} width={cw} height={ch} color="#000000" opacity={0.45} />
                <SkiaImage
                  image={maskImage}
                  x={rx}
                  y={ry}
                  width={imgW}
                  height={imgH}
                  blendMode="dstOut"
                />
              </Group>
            ) : null}
            {peeking && peekImg ? (
              <SkiaImage image={peekImg} x={rx} y={ry} width={imgW} height={imgH} />
            ) : null}
        </Canvas>
        <View
          collapsable={false}
          style={StyleSheet.absoluteFill}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
          onResponderGrant={onGrant}
          onResponderMove={onMove}
          onResponderRelease={onEnd}
          onResponderTerminate={onEnd}
        />
        <View style={[s.hint, { backgroundColor: t.surfaceAlt }]} pointerEvents="none">
          <Caption>{hint}</Caption>
        </View>
        <Pressable
          onPressIn={peekIn}
          onPressOut={peekOut}
          accessibilityRole="button"
          accessibilityLabel="Hold to compare with the original cutout"
          style={[s.peek, { backgroundColor: t.surface, borderColor: t.line }]}>
          <Text style={{ color: t.ink }}>Peek</Text>
        </Pressable>
      </View>

      <View
        style={[
          s.footer,
          { backgroundColor: t.surface, borderTopColor: t.line },
          { paddingBottom: Math.max(insets.bottom, space.s) },
        ]}>
        {saveError ? <Caption>{saveError}</Caption> : null}
        <Btn label="Save cutout" onPress={() => void save()} loading={saving} />
        <Btn label="Cancel" variant="ghost" onPress={onCancel} disabled={saving} />
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  toolbar: {
    flexDirection: "column",
    gap: space.xs,
    paddingHorizontal: space.m,
    paddingTop: space.s,
    paddingBottom: space.s,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.xs,
    alignItems: "center",
  },
  zoomLabel: {
    marginLeft: "auto",
    fontSize: 12,
  },
  canvasWrap: {
    flex: 1,
  },
  canvas: {
    flex: 1,
  },
  hint: {
    position: "absolute",
    top: space.s,
    left: space.m,
    right: space.m,
    borderRadius: 8,
    paddingHorizontal: space.s,
    paddingVertical: space.xs,
  },
  peek: {
    position: "absolute",
    right: space.m,
    bottom: space.m,
    // T-209: Anay asked for a bigger Peek target — ≥48px hit area.
    minWidth: 48,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    borderWidth: StyleSheet.hairlineWidth,
  },
  footer: {
    gap: space.s,
    paddingHorizontal: space.m,
    paddingTop: space.m,
  },
});
