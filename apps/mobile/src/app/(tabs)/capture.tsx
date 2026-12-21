import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, Linking, Platform, StyleSheet, View } from "react-native";
import Animated, { FadeInDown, FadeOut, useReducedMotion } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import type { Correction, GarmentAttrs } from "@styleme/schema";
import { diffCorrections } from "@styleme/schema/corrections";
import { radius, space } from "@styleme/design";
import { AddedChip, Btn, Caption, Card, Progress, Screen, Scroll, Title } from "@/components/ui";
import { TagEditors } from "@/components/tag-editors";
import { TagSummary } from "@/components/tag-summary";
import { bumpFunnel, metaGet, metaSet, upsertGarment } from "@/lib/db";
import { newGarment, persistPhoto } from "@/lib/local";
import { segmentGarment } from "@/lib/segment";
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
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const tone = useToneProfile();
  const reduce = useReducedMotion();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [uri, setUri] = useState<string | null>(null);
  const [originalUri, setOriginalUri] = useState<string | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [attrs, setAttrs] = useState<GarmentAttrs | null>(null);
  /** T-189: this capture's embedding, snapshotted at tag time (never read
   *  the shared tagger's lastEmbedding later — background backfill may have
   *  tagged another item while the review card was open). */
  const draftEmbeddingRef = useRef<string | undefined>(undefined);
  /** T-165: the model's untouched read — the baseline the review-card edits
   *  diff against so inline fixes ride the corrections flywheel (T-008). */
  const [modelAttrs, setModelAttrs] = useState<GarmentAttrs | null>(null);

  /** Review-card tag editing (T-165): patch the draft attrs in place. */
  const patchAttrs = useCallback(
    (p: Partial<GarmentAttrs>) => setAttrs((cur) => (cur ? { ...cur, ...p } : cur)),
    [],
  );
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");
  const [cutoutNote, setCutoutNote] = useState("");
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

  async function shoot() {
    setBusy(true);
    setCutoutNote("");
    setGateNote(null);
    setSaveError(null);
    setStage("Capturing…");
    draftEmbeddingRef.current = undefined;
    // Shutter moment: a single firm tap, not a buzz.
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const start = Date.now();
    log("capture", "taking picture");
    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 0.85, skipProcessing: true });
      if (!photo?.uri) {
        log("capture", "camera returned no photo uri");
        setStage("Capture failed: no photo");
        return;
      }
      log("capture", `picture ready ${photo.width ?? "?"}x${photo.height ?? "?"}`);
      void bumpFunnel("capture_shot");
      const id = `g_${Date.now().toString(36)}`;
      setDraftId(id);
      setOriginalUri(photo.uri);
      let coverage = 0;
      let silhouette: import("@/lib/segment").SilhouetteProfile | null = null;
      let fragmented = false;
      let source = photo.uri;
      try {
        setStage(voice("narrate_capture_finding", tone));
        const seg = await segmentGarment(photo.uri, id);
        coverage = seg.coverage;
        fragmented = seg.fragmented;
        source = seg.cutoutUri;
        // T-115: silhouette profile rides the attrs (absent = legacy no-op).
        silhouette = seg.silhouette;
        setUri(seg.cutoutUri);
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
        setUri(photo.uri);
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
    } catch (err) {
      logError("capture", `shoot FAILED: ${errorText(err)}`);
      // T-120: strangers read the stage line; details stay in the log.
      setStage("Capture failed — try again.");
    } finally {
      setBusy(false);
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
    draftEmbeddingRef.current = undefined;
    setCutoutNote("");
    setGateNote(null);
    setStage("");
    setSaveError(null);
    setEditingTags(false);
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
          <Btn label="Go to wardrobe" variant="ghost" onPress={() => router.replace("/(tabs)/wardrobe")} />
        </Scroll>
      </Screen>
    );
  }

  if (uri && attrs) {
    return (
      <Screen>
        <Scroll>
          <Title>Check this one.</Title>
          <Caption>{gateNote ?? "Check the tags — fix anything wrong, then add it."}</Caption>
          <Image
            source={{ uri }}
            resizeMode="contain"
            style={[s.preview, { backgroundColor: t.surfaceAlt }]}
            accessibilityLabel="Photo of the piece you captured"
          />
          {cutoutNote ? <Caption>{cutoutNote}</Caption> : null}

          {/* T-177: compact summary default so Add/Retake/Skip stay visible in
              the 30-photo flow; T-165's full inline editors expand on demand.
              Edits diff against the model read and ride the corrections
              flywheel on save. */}
          {editingTags ? (
            <>
              {/* T-185: collapse toggle stays above the editors — same spot
                  as Edit tags — so Done editing never requires scrolling
                  past the full ~55-control editor stack. */}
              <Btn label="Done editing" variant="ghost" onPress={() => setEditingTags(false)} />
              <TagEditors draft={attrs} patch={patchAttrs} />
            </>
          ) : (
            <>
              <TagSummary attrs={attrs} />
              <Btn label="Edit tags" variant="ghost" onPress={() => setEditingTags(true)} />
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
              <Btn label="Retake" variant="ghost" onPress={() => retake()} />
            </View>
            <View style={s.footerBtn}>
              <Btn
                label="Skip this piece"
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

  return (
    <Screen style={{ padding: 0 }}>
      {cameraMounted ? (
        <CameraView
          ref={cameraRef}
          style={CAMERA_STYLE}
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
          <Caption>{cameraError ? `Camera didn't start: ${cameraError}` : "Starting camera…"}</Caption>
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
