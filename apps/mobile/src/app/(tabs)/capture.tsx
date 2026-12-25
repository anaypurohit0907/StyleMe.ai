import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, Image, Linking, Platform, StyleSheet, View } from "react-native";
import Animated, { FadeInDown, FadeOut, useReducedMotion } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useIsFocused, useRouter } from "expo-router";
import type { Correction, GarmentAttrs } from "@styleme/schema";
import { diffCorrections } from "@styleme/schema/corrections";
import { radius, space } from "@styleme/design";
import { AddedChip, Btn, Caption, Card, Progress, Screen, Scroll, Title } from "@/components/ui";
import { TagEditors } from "@/components/tag-editors";
import { TagSummary } from "@/components/tag-summary";
import { MaskEditor, type MaskEditorResult } from "@/components/mask-editor";
import { bumpFunnel, metaGet, metaSet, upsertGarment } from "@/lib/db";
import { newGarment, persistPhoto } from "@/lib/local";
import { cutoutPreviewDataUri, prepareEditPhoto, segmentGarment } from "@/lib/segment";
import { getVisionTagger } from "@/lib/vision";
import { errorText, log, logError, logWarn } from "@/lib/pipeline-log";
import { useTheme } from "@/lib/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToneProfile, voice } from "@/lib/tone";

/** Camera-first (T-072): 3-piece minimum, then the first outfit is ready. */
const MIN_SESSION = 3;
const COVERAGE_MAX = 0.65;
const FLASH_MS = 1600;
/** Stable CameraView style — a fresh object every render counts as a prop
 * update and triggers expo-camera's OnViewDidUpdateProps recreate path. */
const CAMERA_STYLE = { flex: 1 } as const;

export default function Capture() {
  const router = useRouter();
  // T-268: Tabs keep Capture mounted — pause the camera stream on background
  // tabs (privacy indicator + battery) via CameraView active={focused}.
  const focused = useIsFocused();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const tone = useToneProfile();
  const reduce = useReducedMotion();
  const cameraRef = useRef<CameraView>(null);
  // T-268: same-frame double-tap guard for the shutter (T-252 covered save()).
  const shootingRef = useRef(false);
  /** T-288: extra gallery picks queued after the first — processed one by
   *  one through the same pipeline so multi-selected photos are never dropped. */
  const pendingPicksRef = useRef<string[]>([]);
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [uri, setUri] = useState<string | null>(null);
  const [originalUri, setOriginalUri] = useState<string | null>(null);
  // T-289: prepared (EXIF-baked, ≤1024) copy shown in the mask editor so its
  // coordinates match the image recompositeFromMask saves against.
  const [editPhotoUri, setEditPhotoUri] = useState<string | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [attrs, setAttrs] = useState<GarmentAttrs | null>(null);
  /** T-189: this capture's embedding, snapshotted at tag time (never read
   *  the shared tagger's lastEmbedding later — background backfill may have
   *  tagged another item while the review card was open). */
  const draftEmbeddingRef = useRef<string | undefined>(undefined);
  /** T-165: the model's untouched read — the baseline the review-card edits
   *  diff against so inline fixes ride the corrections flywheel (T-008). */
  const [modelAttrs, setModelAttrs] = useState<GarmentAttrs | null>(null);

  /** T-168c: the segmentation artifacts that make the freehand editor
   *  possible (binary mask + probability map, both on the 320² model grid);
   *  null on the fallback path — no mask to edit, user stays on full photo. */
  const [segArtifacts, setSegArtifacts] = useState<{
    editMask: Uint8Array;
    probMap: Float32Array;
  } | null>(null);
  /** T-168c: mask hints that drive the editor's default mode + gate note. */
  const [segHints, setSegHints] = useState<{
    fragmented: boolean;
    coverage: number;
    usedMask: boolean;
  } | null>(null);
  /** T-168c: the freehand editor is mounted (it replaces the whole screen). */
  const [editingMask, setEditingMask] = useState(false);
  const [openingEditor, setOpeningEditor] = useState(false);
  /** T-168c: fields the post-edit re-tag flipped — highlighted, never silent. */
  const [changedFields, setChangedFields] = useState<string[]>([]);
  /** T-168c: the re-tag is running (caption; `busy` separately gates Save). */
  const [retagging, setRetagging] = useState(false);
  /** T-168c: set when the re-tag failed but the edit stands (honest line). */
  const [retagNote, setRetagNote] = useState<string | null>(null);
  /** T-168c: the preview's display source. The editor overwrites
   *  cutouts/<id>.png in place, so after an edit this holds a fresh data:
   *  URI (same file URI = RN Image does not reload). Normally === uri. */
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  /** Review-card tag editing (T-165): patch the draft attrs in place. */
  const patchAttrs = useCallback(
    (p: Partial<GarmentAttrs>) => setAttrs((cur) => (cur ? { ...cur, ...p } : cur)),
    [],
  );
  const [busy, setBusy] = useState(false);
  /** T-252: double-tap guard — state re-render lags the second tap, so the
   *  save gate needs a ref. Add double-counts the session ring otherwise. */
  const savingRef = useRef(false);
  const [stage, setStage] = useState("");
  const [cutoutNote, setCutoutNote] = useState("");
  // T-216: the model's slot confidence (0..1) for the review line. 0 = the
  // tagger did not report one (mock / legacy) — the line hides regardless of
  // the setting, so placeholders never wear a fake percentage.
  const [slotConfidence, setSlotConfidence] = useState(0);
  // Settings → "Tag confidence" (default on; "off" hides the line).
  const [showConfidence, setShowConfidence] = useState(true);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  // T-164: CameraView stays mounted across captures (no key remount — see
  // resetDraft). cameraMounted only flips false briefly for the mount-error
  // retry so the old native view's cleanup (cameraProvider.unbindAll()) runs
  // before the new view binds.
  const [cameraMounted, setCameraMounted] = useState(true);
  const remountTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [sessionCount, setSessionCount] = useState(0);
  const sessionCountRef = useRef(0);
  const [gateNote, setGateNote] = useState<string | null>(null);
  const [flash, setFlash] = useState<{ thumb: string } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  // T-177: compact review default; full editors expand on demand.
  const [editingTags, setEditingTags] = useState(false);

  // First open can sit on an unresolved permission. Ask proactively and keep
  // the UI honest while the camera hardware warms up.
  useEffect(() => {
    if (permission && permission.status === "undetermined" && permission.canAskAgain) {
      void requestPermission();
    }
  }, [permission, requestPermission]);

  // T-267: useCameraPermissions has no foreground refresh — after the user
  // follows "Open Settings" and grants camera access, re-read the permission
  // when the app returns to the foreground so the denied screen clears.
  useEffect(() => {
    if (!permission || permission.granted) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void getPermission();
    });
    return () => sub.remove();
  }, [permission, getPermission]);

  // T-216/T-250: Settings → "Tag confidence" (default on; "off" hides the
  // line). Tabs keep Capture mounted, so refresh on focus — a toggle in
  // Settings must apply to the already-mounted review card without restart.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      metaGet("showTagConfidence")
        .then((raw) => {
          if (alive) setShowConfidence(raw !== "off");
        })
        .catch(() => {
          // Default (on) stands.
        });
      return () => {
        alive = false;
      };
    }, []),
  );

  // T-074: the 3-piece ring must survive tab switches and restarts — keep the
  // counter in meta instead of component-local state (Rei#2).
  useEffect(() => {
    metaGet("captureSessionCount")
      .then((v) => {
        const n = Number.parseInt(v ?? "0", 10);
        // Ignore the read if a save already landed first (metaGet races the
        // first capture) — the local count is newer than the stored one.
        if (Number.isFinite(n) && n > 0 && sessionCountRef.current === 0) {
          sessionCountRef.current = n;
          setSessionCount(n);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    sessionCountRef.current = sessionCount;
  }, [sessionCount]);

  // The "Added ✓" confirmation is a brief flash, then the camera is all that matters.
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), FLASH_MS);
    return () => clearTimeout(t);
  }, [flash]);

  /** T-266: shared pre-shot reset for camera captures and gallery picks. */
  function clearDraftForShot() {
    setCutoutNote("");
    setGateNote(null);
    setSaveError(null);
    // T-168c: a new capture is a fresh review — drop the previous draft's
    // editor state (artifacts, hints, change marks, preview override).
    setSegArtifacts(null);
    setSegHints(null);
    setChangedFields([]);
    setRetagNote(null);
    setPreviewSrc(null);
    draftEmbeddingRef.current = undefined;
  }

  /** T-266: the capture pipeline after a photo exists (camera or gallery) —
   * segment → tag → narration → review card. Identical for both inputs. */
  async function processPhoto(photoUri: string, width?: number, height?: number) {
    const start = Date.now();
    log("capture", `picture ready ${width ?? "?"}x${height ?? "?"}`);
    void bumpFunnel("capture_shot");
    const id = `g_${Date.now().toString(36)}`;
    setDraftId(id);
    setOriginalUri(photoUri);
    let coverage = 0;
    let silhouette: import("@/lib/segment").SilhouetteProfile | null = null;
    let fragmented = false;
    let source = photoUri;
    try {
      setStage(voice("narrate_capture_finding", tone));
      const seg = await segmentGarment(photoUri, id);
      coverage = seg.coverage;
      fragmented = seg.fragmented;
      source = seg.cutoutUri;
      // T-115: silhouette profile rides the attrs (absent = legacy no-op).
      silhouette = seg.silhouette;
      setUri(seg.cutoutUri);
      // T-168c/T-209: retain the editable mask artifacts + failure hints
      // for the freehand editor (fallback now ships an all-kept mask so
      // the user can manually erase a background the model couldn't cut).
      setSegArtifacts(
        seg.editMask && seg.probMap ? { editMask: seg.editMask, probMap: seg.probMap } : null,
      );
      setSegHints({ fragmented: seg.fragmented, coverage: seg.coverage, usedMask: seg.usedMask });
      setPreviewSrc(seg.cutoutUri);
      // T-087/T-089: segment.ts owns the mask gate via usedMask; only the
      // fallback gets a note (no dead "Background removed." on auto-save,
      // no contradictory captions in the low-confidence band).
      setCutoutNote(
        seg.usedMask
          ? ""
          : "Couldn't separate the background — using the full photo. A plain surface helps.",
      );
    } catch (err) {
      logWarn("capture", `cutout path failed: ${errorText(err)}`);
      setCutoutNote("Couldn't separate the background — using the full photo. A plain surface helps.");
      setUri(photoUri);
      setPreviewSrc(photoUri);
    }
    // T-076 narration: one honest line through cutout + tagging, then the
    // success line. The review card keeps the promise visible.
    const taggedLine = voice("narrate_capture_tagged", tone, id);
    const tagger = getVisionTagger();
    const tagged = tagger.tagWithConfidence
      ? await tagger.tagWithConfidence(source)
      : { attrs: await tagger.tag(source), slotConfidence: 0 };
    // T-189: snapshot immediately after this tag call resolves (the tagger
    // queue guarantees no other call interleaves); saveDraft reuses it.
    draftEmbeddingRef.current = (tagger as { lastEmbedding?: string }).lastEmbedding;
    // T-115: attach the measured silhouette before any save/review path.
    if (silhouette) tagged.attrs.silhouette = silhouette;
    // T-150: accessory statement mass — cutout area × chroma (sheen factor
    // deferred per the T-149 negative). Silhouette presence gates on a
    // good mask: a fallback's coverage reads full-frame and would inflate.
    if (silhouette && tagged.attrs.slot === "accessory" && tagged.attrs.chroma != null) {
      const areaNorm = Math.min(1, coverage / 0.35);
      tagged.attrs.statement =
        Math.round(Math.min(1, areaNorm * tagged.attrs.chroma) * 100) / 100;
    }
    log(
      "capture",
      `tags slot=${tagged.attrs.slot} subtype=${tagged.attrs.subtype ?? "-"} color=${tagged.attrs.colors.join(",")} conf=${tagged.slotConfidence.toFixed(2)} cov=${coverage.toFixed(2)}`,
    );
    setSlotConfidence(tagged.slotConfidence);
    // T-165 (Anay's order): NO auto-save — every capture pauses on the
    // review card with the full tag editors; saving is always an explicit
    // user confirmation. The old confident/auto-save path is gone, which
    // also simplifies the T-164 lifecycle: every reset comes from the
    // review card, so the camera always re-gates on onCameraReady.
    setStage(taggedLine);
    // Let "Tagged — check me." breathe ~1.2s before the review card,
    // so the narration line isn't a flash (skip when reduce-motion).
    if (!reduce) await new Promise((r) => setTimeout(r, 1200));
    setAttrs(tagged.attrs);
    setModelAttrs(tagged.attrs);
    setGateNote(
      fragmented
        ? "The cutout came out rough — check this one before it joins your wardrobe."
        : coverage > COVERAGE_MAX
          ? "The background looks busy — check this one before it joins your wardrobe."
          : null,
    );
    setStage("");
    log("capture", `ready in ${Date.now() - start}ms`);
  }

  async function shoot() {
    if (shootingRef.current) return;
    shootingRef.current = true;
    pendingPicksRef.current = [];
    setBusy(true);
    clearDraftForShot();
    setStage("Capturing…");
    // Shutter moment: a single firm tap, not a buzz.
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 0.85, skipProcessing: true });
      if (!photo?.uri) {
        log("capture", "camera returned no photo uri");
        setStage("No photo captured — try again.");
        return;
      }
      await processPhoto(photo.uri, photo.width, photo.height);
    } catch (err) {
      logError("capture", `shoot FAILED: ${errorText(err)}`);
      // T-120: strangers read the stage line; details stay in the log.
      setStage("Capture failed — try again.");
    } finally {
      shootingRef.current = false;
      setBusy(false);
    }
  }

  /** T-266: pick one image from the phone's gallery and run the exact same
   * capture pipeline as a live shot (segment → tag → review → confirm/save). */
  async function pickFromGallery() {
    if (busy || shootingRef.current) return;
    shootingRef.current = true;
    setBusy(true);
    setStage("");
    setSaveError(null);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: false,
        quality: 1,
      });
      if (result.canceled) return;
      const assets = (result.assets ?? []).filter((a) => !!a?.uri);
      const asset = assets[0];
      if (!asset?.uri) {
        setStage("Capture failed — try again.");
        return;
      }
      // T-288: some Android photo pickers still return several assets even
      // when single-select is requested — queue the extras and process every
      // selected photo through the same pipeline (never silently drop them).
      pendingPicksRef.current = assets.slice(1).map((a) => a.uri);
      clearDraftForShot();
      setStage("Capturing…");
      await processPhoto(asset.uri, asset.width, asset.height);
    } catch (err) {
      pendingPicksRef.current = [];
      logError("capture", `gallery pick FAILED: ${errorText(err)}`);
      setStage("Couldn't open the gallery — try again.");
    } finally {
      shootingRef.current = false;
      setBusy(false);
    }
  }

  /** T-288: process the next queued gallery pick (same pipeline as camera). */
  async function processNextPendingPick() {
    if (shootingRef.current) return;
    const next = pendingPicksRef.current.shift();
    if (!next) return;
    shootingRef.current = true;
    setBusy(true);
    setStage("Capturing…");
    setSaveError(null);
    try {
      clearDraftForShot();
      await processPhoto(next);
    } catch (err) {
      logError("capture", `queued gallery pick FAILED: ${errorText(err)}`);
      setStage("Capture failed — try again.");
    } finally {
      shootingRef.current = false;
      setBusy(false);
      // T-314: do NOT self-schedule here — with 3+ picks this fired 120ms
      // after opening B's review card and overwrote B's draft with C.
      // Advancement happens solely from resetDraft() on Save/Skip/Retake.
    }
  }

  function resetDraft() {
    // T-165: the review card is now the ONLY path — every capture pauses for
    // confirmation, so every reset returns from that Screen. Clearing the
    // draft remounts a fresh CameraView; gate the shutter until its
    // onCameraReady fires (T-164: one mounted camera + re-gate, no key race).
    setCameraReady(false);
    setUri(null);
    setOriginalUri(null);
    setDraftId(null);
    setAttrs(null);
    setModelAttrs(null);
    setSlotConfidence(0);
    draftEmbeddingRef.current = undefined;
    setCutoutNote("");
    setGateNote(null);
    setStage("");
    setSaveError(null);
    setEditingTags(false);
    // T-168c: the editor is per-draft — it dies with the draft.
    setSegArtifacts(null);
    setSegHints(null);
    setEditingMask(false);
    setEditPhotoUri(null);
    setOpeningEditor(false);
    setChangedFields([]);
    setRetagging(false);
    setRetagNote(null);
    setPreviewSrc(null);
    // T-288: if the user multi-selected gallery photos, the next queued one
    // starts processing as soon as this draft clears (save/skip/retake).
    if (pendingPicksRef.current.length > 0) {
      setTimeout(() => {
        void processNextPendingPick();
      }, 120);
    }
    // T-164 root cause (kept for the record): remounting CameraView via key
    // after each save raced the old instance's OnViewDestroys ->
    // cleanupCamera() -> cameraProvider.unbindAll() against the new
    // instance's bind, leaving ImageCapture unbound — every later
    // takePictureAsync failed until relaunch.
  }

  function retake() {
    void bumpFunnel("capture_retake");
    // Review card unmounts CameraView; resetDraft re-gates on onCameraReady.
    resetDraft();
  }

  /** T-168c: open the freehand cutout editor (plan §3). The default mode
   *  follows the failure hint: fragmented → add the missing pieces; busy
   *  background (high coverage) → erase the extras. */
  async function openEditor() {
    if (!segArtifacts || !originalUri || openingEditor) return;
    void bumpFunnel("capture_adjustcutout_open");
    setChangedFields([]);
    setRetagNote(null);
    setOpeningEditor(true);
    try {
      // T-289: open on the same prepared (EXIF-baked, ≤1024) image the save
      // path recomposites against — raw originalUri can differ in orientation
      // / aspect, shifting strokes off the border the user sees.
      const prepared = await prepareEditPhoto(originalUri);
      setEditPhotoUri(prepared);
      setEditingMask(true);
    } finally {
      setOpeningEditor(false);
    }
  }

  /** Stable per-field reading of the chip-able attrs (the diff vocabulary). */
  function chipVal(a: GarmentAttrs, f: string): string {
    switch (f) {
      case "colors":
        return [...a.colors].sort().join("+");
      case "fabric":
        return a.fabric?.class === "__none__" ? "none" : (a.fabric?.class ?? "");
      case "subtype":
        return a.subtype ?? "";
      default:
        return String(a[f as keyof GarmentAttrs]);
    }
  }

  /**
   * T-168c: the user fixed the cutout (plan §6) — re-read the tags from the
   * new composite and refresh the chips. The re-read never clobbers a field
   * the user already corrected (their correction stands); fields they left
   * alone take the fresh read, and anything that differs from the pre-edit
   * chips is marked (changedFields → the highlight is the honest UI).
   */
  async function handleEditorDone(result: MaskEditorResult) {
    const pre = attrs;
    const id = draftId;
    setEditingMask(false);
    setEditPhotoUri(null);
    if (!pre || !id) return;
    void bumpFunnel("capture_adjustcutout_done");
    setUri(result.cutoutUri);
    // T-249: the user's edit replaced the cutout — the fallback "using the
    // full photo" note is stale even if the tag re-read below fails.
    setCutoutNote("");
    setSegHints({ fragmented: result.fragmented, coverage: result.coverage, usedMask: true });
    setGateNote(
      result.fragmented
        ? "The cutout still looks rough — you can keep adjusting."
        : result.coverage > COVERAGE_MAX
          ? "The background still looks busy — you can keep erasing."
          : null,
    );
    setBusy(true);
    setRetagging(true);
    setRetagNote(null);
    try {
      // The save overwrote cutouts/<id>.png in place — fresh data: URI so
      // the preview shows the post-edit pixels (same file URI = no reload).
      setPreviewSrc(await cutoutPreviewDataUri(result.cutoutUri));
      const tagger = getVisionTagger();
      const retagged = tagger.tagWithConfidence
        ? await tagger.tagWithConfidence(result.cutoutUri)
        : { attrs: await tagger.tag(result.cutoutUri), slotConfidence: 0 };
      setSlotConfidence(retagged.slotConfidence);
      // The model's fresh read becomes the new baseline: the corrections
      // flywheel on save diffs the user's confirm-time edits against it.
      const base = retagged.attrs;
      if (result.silhouette) base.silhouette = result.silhouette;
      const next: GarmentAttrs = { ...base };
      const changed: string[] = [];
      // User-touched = differs from the model's baseline (pre-edit).
      const kept = (f: string) => (modelAttrs ? chipVal(pre, f) !== chipVal(modelAttrs, f) : false);
      const flip = (f: string) => {
        if (chipVal(next, f) !== chipVal(pre, f)) changed.push(f);
      };
      if (kept("slot")) next.slot = pre.slot;
      else flip("slot");
      if (kept("subtype")) next.subtype = pre.subtype;
      else flip("subtype");
      if (kept("colors")) {
        next.colors = pre.colors;
        if (pre.colorHsv) next.colorHsv = pre.colorHsv;
      } else flip("colors");
      if (kept("pattern")) next.pattern = pre.pattern;
      else flip("pattern");
      if (kept("fit")) next.fit = pre.fit;
      else flip("fit");
      if (kept("formality")) next.formality = pre.formality;
      else flip("formality");
      if (kept("season")) next.season = pre.season;
      else flip("season");
      if (kept("material")) next.material = pre.material;
      else flip("material");
      if (kept("fabric")) {
        next.fabric = pre.fabric;
        next.denim = pre.denim;
      } else flip("fabric");
      // T-150: statement mass is measured from the mask, not re-tagged —
      // recompute from the edited coverage (shoot() does the same).
      if (next.slot === "accessory" && next.chroma != null) {
        const areaNorm = Math.min(1, result.coverage / 0.35);
        next.statement = Math.round(Math.min(1, areaNorm * next.chroma) * 100) / 100;
      }
      setModelAttrs(base);
      setAttrs(next);
      setChangedFields(changed);
      log(
        "capture",
        `adjustcutout done id=${id} ${result.durationMs}ms strokes=${result.nStrokes} snaps=${result.snapPulls} cov=${result.coverage.toFixed(2)} changed=${changed.join(",") || "-"}`,
      );
    } catch (err) {
      // The edit stands; only the re-read failed — tags stay as they were.
      logWarn("capture", `re-tag after mask edit failed: ${errorText(err)}`);
      setRetagNote("Cutout updated — the tag re-read didn't finish, so the tags are as they were.");
    } finally {
      setBusy(false);
      setRetagging(false);
    }
  }

  const onCameraReady = useCallback(() => {
    setCameraError(null);
    setCameraReady(true);
  }, []);

  const onCameraMountError = useCallback((event: { message: string }) => {
    setCameraReady(false);
    setCameraError(event.message);
  }, []);

  const retryCamera = useCallback(() => {
    setCameraError(null);
    setCameraReady(false);
    // Unmount the broken view first so its native cleanup (unbindAll) completes
    // before a fresh CameraView binds — remounting in place races the unbind.
    setCameraMounted(false);
    if (remountTimer.current) clearTimeout(remountTimer.current);
    remountTimer.current = setTimeout(() => {
      remountTimer.current = null;
      setCameraMounted(true);
    }, 150);
  }, []);

  async function saveDraft(
    id: string,
    nextAttrs: GarmentAttrs,
    photoUri: string,
    original: string | null,
    corrections: Correction[] = [],
  ) {
    setBusy(true);
    setStage("Saving…");
    setSaveError(null);
    log("capture", `save ${id} slot=${nextAttrs.slot}`);
    try {
      const originalRef = original ? await persistPhoto(original, id) : undefined;
      // T-095/T-189: persist the embedding snapshotted by this capture's tag
      // call (not the shared tagger's current lastEmbedding — backfill may
      // have run while the review card was open).
      const embedding = draftEmbeddingRef.current;
      const garment = newGarment(id, nextAttrs, photoUri, originalRef, embedding);
      // T-165: corrections made at confirm time ship with the garment —
      // re-scan re-applies them (applyCorrections) like item-sheet fixes.
      if (corrections.length > 0) garment.corrections = corrections;
      await upsertGarment(garment);
      log("capture", `saved ${id} photo=${photoUri.split("/").pop() ?? photoUri}`);
      const saves = await bumpFunnel("capture_saved");
      if (saves === 1) await bumpFunnel("first_capture");
      const next = sessionCountRef.current + 1;
      sessionCountRef.current = next;
      setSessionCount(next);
      void metaSet("captureSessionCount", String(next));
      setFlash({ thumb: photoUri });
      // T-165: every save is a review-card confirmation — reset re-gates
      // the camera (T-164 lifecycle).
      resetDraft();
    } catch (err) {
      logError("capture", `save FAILED: ${errorText(err)}`);
      // Keep the draft on screen so the user can retry without losing the shot.
      setDraftId(id);
      setAttrs(nextAttrs);
      setUri(photoUri);
      setOriginalUri(original);
      // Strangers read this, not the log — keep it human; details stay in the log.
      setSaveError("Couldn't save this one — try again.");
      setStage("");
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (savingRef.current) return; // T-252: fast double-tap saves once
    if (!uri || !attrs || !draftId) return;
    savingRef.current = true;
    try {
      await saveDraftInner();
    } finally {
      savingRef.current = false;
    }
  }

  async function saveDraftInner() {
    // T-252: keep the narrowing from save()'s early return inside the inner
    // function (uri/attrs/draftId are non-null for the whole save body).
    if (!uri || !attrs || !draftId) return;
    // T-165: inline edits are real corrections — diff against the model's
    // untouched read so the flywheel (T-008/T-135/retraining) learns from
    // confirm-time fixes exactly like item-sheet fixes.
    const corrections =
      modelAttrs && modelAttrs !== attrs ? diffCorrections(modelAttrs, attrs) : [];
    if (corrections.length > 0) {
      log("capture", `confirm-time corrections: ${corrections.map((c) => c.field).join(",")}`);
    }
    await saveDraft(draftId, attrs, uri, originalUri, corrections);
  }

  if (Platform.OS === "web") {
    return (
      <Screen>
        <Scroll>
          <Title>Add a piece</Title>
          <Caption>Camera capture runs on iOS/Android. Use a dev build or Expo Go on your phone.</Caption>
        </Scroll>
      </Screen>
    );
  }

  // T-168c: the freehand editor is a full screen. It saves over the cutout
  // and returns the edited grid + telemetry; onDone re-tags + marks flips.
  if (editingMask && uri && editPhotoUri && draftId && segArtifacts) {
    return (
      <MaskEditor
        photoUri={editPhotoUri}
        cutoutUri={uri}
        editMask={segArtifacts.editMask}
        probMap={segArtifacts.probMap}
        id={draftId}
        initialMode={
          // T-209: fallback cutout starts all-kept → default to Erase so the
          // first stroke trims background; real masks keep the hint logic.
          !segHints || !segHints.usedMask
            ? "erase"
            : segHints.fragmented
              ? "add"
              : segHints.coverage > COVERAGE_MAX
                ? "erase"
                : "add"
        }
        onDone={(r) => void handleEditorDone(r)}
        onCancel={() => {
          setEditingMask(false);
          setEditPhotoUri(null);
        }}
      />
    );
  }

  if (uri && attrs) {
    return (
      <Screen>
        <Scroll>
          <Title>Check this one.</Title>
          <Caption>{gateNote ?? "Check the tags — fix anything wrong, then add it."}</Caption>
          <Image
            source={{ uri: previewSrc ?? uri }}
            resizeMode="contain"
            style={[s.preview, { backgroundColor: t.surfaceAlt }]}
            accessibilityLabel="Photo of the piece you captured"
          />
          {retagging ? (
            <View style={s.retagLine}>
              <ActivityIndicator size="small" color={t.accent} />
              <Caption>Re-reading tags from your fixed cutout…</Caption>
            </View>
          ) : null}
          {cutoutNote ? <Caption>{cutoutNote}</Caption> : null}
          {showConfidence && slotConfidence > 0 ? (
            // T-216: real number only — a mock tagger reports 0 and stays silent.
            <Caption>Tag confidence: {Math.round(slotConfidence * 100)}%</Caption>
          ) : null}
          {changedFields.length > 0 ? (
            <Caption>Tags re-read from your fixed cutout — changes marked.</Caption>
          ) : null}
          {retagNote ? <Caption>{retagNote}</Caption> : null}

          {/* T-177: compact summary default so Add/Retake/Skip stay visible in
              the 30-photo flow; T-165's full inline editors expand on demand.
              Edits diff against the model read and ride the corrections
              flywheel on save. T-168c: Adjust cutout sits beside the tag
              button in both modes (plan §3 affordance). */}
          {editingTags ? (
            <>
              {/* T-185: collapse toggle stays above the editors — same spot
                  as Edit tags — so Done editing never requires scrolling
                  past the full ~55-control editor stack. */}
              <View style={s.footerRow}>
                <View style={s.footerBtn}>
                  <Btn label="Done editing" variant="ghost" onPress={() => setEditingTags(false)} />
                </View>
                {segArtifacts ? (
                  <View style={s.footerBtn}>
                    <Btn label="Adjust cutout" variant="ghost" onPress={() => void openEditor()} disabled={busy} loading={openingEditor} />
                  </View>
                ) : null}
              </View>
              <TagEditors draft={attrs} patch={patchAttrs} changed={changedFields} />
            </>
          ) : (
            <>
              <TagSummary attrs={attrs} changed={changedFields} />
              <View style={s.footerRow}>
                <View style={s.footerBtn}>
                  <Btn label="Edit tags" variant="ghost" onPress={() => setEditingTags(true)} disabled={busy} />
                </View>
                {segArtifacts ? (
                  <View style={s.footerBtn}>
                    <Btn label="Adjust cutout" variant="ghost" onPress={() => void openEditor()} disabled={busy} loading={openingEditor} />
                  </View>
                ) : null}
              </View>
            </>
          )}

          {saveError ? (
            <Card style={{ gap: space.s, borderColor: t.bad }}>
              <Caption>{saveError}</Caption>
            </Card>
          ) : null}
        </Scroll>
        <View
          style={[
            s.reviewFooter,
            {
              backgroundColor: t.surface,
              borderTopColor: t.line,
              // Dark mode's glass tab bar is an absolute overlay; keep the
              // primary action above it (same 64+inset rule as Scroll).
              paddingBottom: space.m + (t.isDark ? 64 + insets.bottom : insets.bottom),
            },
          ]}>
          <Btn label="Add to wardrobe" onPress={() => void save()} loading={busy} />
          <View style={s.footerRow}>
            <View style={s.footerBtn}>
              <Btn label="Retake" variant="ghost" onPress={() => retake()} disabled={busy} />
            </View>
            <View style={s.footerBtn}>
              <Btn
                label="Skip this piece"
                disabled={busy}
                variant="ghost"
                onPress={() => {
                  void bumpFunnel("capture_skip");
                  resetDraft();
                }}
              />
            </View>
          </View>
        </View>
      </Screen>
    );
  }

  if (!permission) {
    return (
      <Screen>
        <Scroll>
          <Title>Camera</Title>
          <ActivityIndicator color={t.accent} style={{ marginTop: space.m }} />
          <Caption>Checking permission…</Caption>
        </Scroll>
      </Screen>
    );
  }

  if (!permission.granted) {
    // Blocked covers "denied forever" AND any no-ask state (Rei T-074 review):
    // once canAskAgain is false, the request button can never succeed.
    const blocked = !permission.canAskAgain;
    return (
      <Screen>
        <Scroll>
          <Title>Camera</Title>
          <Caption>StyleMe photographs your clothes to tag them. Photos stay on your phone.</Caption>
          {blocked ? (
            <>
              <Caption>
                Camera access is off. Enable it in your system settings for StyleMe, then come back.
              </Caption>
              <Btn label="Open Settings" onPress={() => void Linking.openSettings()} />
            </>
          ) : (
            <Btn label="Allow camera" onPress={() => void requestPermission()} />
          )}
          <Btn label="Pick from gallery" onPress={() => void pickFromGallery()} loading={busy} />
          <Btn label="Go to wardrobe" variant="ghost" onPress={() => router.replace("/(tabs)/wardrobe")} />
        </Scroll>
      </Screen>
    );
  }

  return (
    <Screen style={{ padding: 0 }}>
      {cameraMounted ? (
        <CameraView
          ref={cameraRef}
          style={CAMERA_STYLE}
          active={focused}
          facing="back"
          onCameraReady={onCameraReady}
          onMountError={onCameraMountError}
        />
      ) : null}
      <View pointerEvents="none" style={s.guide} />
      {flash ? (
        <Animated.View
          pointerEvents="none"
          style={s.flash}
          entering={reduce ? undefined : FadeInDown.duration(220)}
          exiting={reduce ? undefined : FadeOut.duration(280)}
          accessible
          accessibilityLabel={voice("save_confirmation", tone, flash.thumb)}>
          <Image source={{ uri: flash.thumb }} style={[s.flashThumb, { backgroundColor: t.surfaceAlt }]} />
          <AddedChip label={voice("new_item_added", tone, flash.thumb)} />
          {/* T-076: the confirmation rendered as a sentence, not just a chip. */}
          <Caption>{voice("save_confirmation", tone, flash.thumb)}</Caption>
        </Animated.View>
      ) : null}
      {!cameraReady && (
        <View style={[s.cameraLoading, { backgroundColor: t.overlayStrong }]}>
          <ActivityIndicator color={t.accent} size="large" />
          <Caption>{cameraError ? "Camera didn't start — try again. Details are in the scan log." : "Starting camera…"}</Caption>
          {cameraError && (
            <Btn label="Retry camera" variant="ghost" onPress={retryCamera} />
          )}
        </View>
      )}
      <View
        style={[
          s.camBar,
          {
            backgroundColor: t.overlaySoft,
            // Dark mode's glass tab bar is an absolute overlay; keep the
            // primary Capture button above it (same 64+inset rule as Scroll).
            paddingBottom: space.xl + (t.isDark ? 64 + insets.bottom : 0),
          },
        ]}>
        {sessionCount > 0 ? (
          <Progress
            value={Math.min(1, sessionCount / MIN_SESSION)}
            label={`${Math.min(sessionCount, MIN_SESSION)} of ${MIN_SESSION} pieces`}
          />
        ) : null}
        <Caption>
          {sessionCount >= MIN_SESSION
            ? "3 pieces → first outfit ready."
            : stage || "One piece per shot. We'll guess; you can fix it later."}
        </Caption>
        <Btn
          label={busy ? stage || "Working…" : "Capture"}
          onPress={() => void shoot()}
          loading={busy}
          disabled={!cameraReady}
        />
        <Btn
          label="Pick from gallery"
          variant="ghost"
          onPress={() => void pickFromGallery()}
          disabled={busy}
        />
        {sessionCount >= MIN_SESSION ? (
          <Btn
            label="See your first outfit"
            variant="ghost"
            onPress={() => {
              // Ring served its purpose — reset so the next capture visit
              // starts a fresh "0 of 3" instead of a stale complete state.
              sessionCountRef.current = 0;
              setSessionCount(0);
              void metaSet("captureSessionCount", "0");
              router.replace("/(tabs)");
            }}
          />
        ) : null}
      </View>
      {busy && (
        <View style={[s.busyOverlay, { backgroundColor: t.overlayStrong }]}>
          <ActivityIndicator color={t.accent} size="large" />
          <Caption>{stage || "Working…"}</Caption>
        </View>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  // T-187: capped preview height so compact summary + Edit tags fit above the
  // sticky footer on a standard phone (was aspectRatio 0.8 ≈ 450dp tall).
  preview: { width: "100%", height: 220, borderRadius: radius.md },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: space.s, alignItems: "center" },
  guide: {
    position: "absolute",
    top: "12%",
    left: "8%",
    right: "8%",
    bottom: "26%",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.75)",
    borderRadius: radius.lg,
    borderStyle: "dashed",
  },
  cameraLoading: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: space.s,
  },
  busyOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    padding: space.l,
    paddingTop: space.xl * 2,
    gap: space.m,
  },
  reviewFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.m,
    paddingTop: space.m,
    gap: space.s,
  },
  footerRow: { flexDirection: "row", gap: space.s },
  footerBtn: { flex: 1 },
  retagLine: { flexDirection: "row", alignItems: "center", gap: space.xs },
  camBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: space.m,
    paddingBottom: space.xl,
    gap: space.s,
  },
  flash: {
    position: "absolute",
    top: space.xl * 2,
    left: 0,
    right: 0,
    alignItems: "center",
    gap: space.s,
  },
  flashThumb: {
    width: 84,
    height: 84,
    borderRadius: radius.md,
  },
});
