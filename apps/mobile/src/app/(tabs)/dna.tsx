import { useCallback, useEffect, useRef, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, View, StyleSheet, TextInput } from "react-native";
import * as Sentry from "@sentry/react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Constants from "expo-constants";
import { useFocusEffect } from "expo-router";
import type { PreferenceVector } from "@styleme/schema";
import { emptyPreference } from "@styleme/schema";
import { paletteSwatch, space } from "@styleme/design";
import {
  AnimatedPressable,
  Body,
  Btn,
  Caption,
  Card,
  Chip,
  Confirm,
  Display,
  Screen,
  Scroll,
  TextLink,
  Title,
  usePressFeedback,
} from "@/components/ui";
import { ScanLog } from "@/components/scan-log";
import { answerPoll, getPendingPoll, loadPrefs, resolveCityWeather, savePrefs, type Poll } from "@/lib/local";
import { enqueueLearningReset } from "@/lib/sync-queue";
import { useToneProfile, voice } from "@/lib/tone";
import { applyCorrections } from "@styleme/schema/corrections";
import { bumpFunnel, getFunnel, getGarment, listGarments, metaGet, metaSet, upsertGarment, type FunnelEvent } from "@/lib/db";
import { getTaggerHealth, getVisionTagger, setVisionTagger } from "@/lib/vision";
import { segmentGarment } from "@/lib/segment";
import { errorText, log, logError, logWarn, withTimeout } from "@/lib/pipeline-log";
import {
  currentSurpriseVariant,
  setThemePreference,
  useTheme,
  useThemePreference,
  type ThemePreference,
} from "@/lib/theme";
import { setCrashReporting } from "@/lib/sentry";
import { exportBackup, formatBackupSize, restoreBackup } from "@/lib/backup";
import { previewUpdate } from "@/lib/update";
import * as FileSystem from "expo-file-system/legacy";
import { base64ToBytes } from "@styleme/engine";

const ITEM_TIMEOUT = 120_000;

/** Beta-gate counters shown in Diagnostics (counts only, no PII). */
const FUNNEL_ORDER: FunnelEvent[] = [
  "onboarding_start",
  "onboarding_complete",
  "first_capture",
  "capture_saved",
  "first_wear",
  "wear_logged",
  "streak_milestone",
  "poll_answered",
];

function BarFill({ value, color }: { value: number; color: string }) {
  const pct = Math.max(0, Math.min(1, (value + 1) / 2));
  const width = useSharedValue(pct);
  const reduce = useReducedMotion();
  useEffect(() => {
    width.value = reduce ? pct : withTiming(pct, { duration: 320 });
  }, [pct, reduce, width]);
  const style = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));
  return <Animated.View style={[s.fill, { backgroundColor: color }, style]} />;
}

function Bars({ data, swatches }: { data: Record<string, number>; swatches?: boolean }) {
  const t = useTheme();
  const entries = Object.entries(data)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  if (entries.length === 0) return <Caption>Nothing learned yet. Pick a few outfits.</Caption>;
  return (
    <View style={{ gap: space.s }}>
      {entries.map(([k, v]) => (
        <View key={k} style={s.row}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: space.s, width: 110 }}>
            {swatches && (
              <View style={[s.dot, { backgroundColor: paletteSwatch[k] ?? t.inkFaint }]} />
            )}
            <Caption>{k}</Caption>
          </View>
          <View style={[s.track, { backgroundColor: t.surfaceAlt }]}>
            <BarFill value={v} color={v >= 0 ? t.accent : t.inkFaint} />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * T-216 settings rows. No Switch primitive exists in ui.tsx — this small
 * track+thumb row is the house pattern (AnimatedPressable + press feedback).
 */
function Toggle({ on, onToggle, label, hint, disabled }: { on: boolean; onToggle: () => void; label: string; hint?: string; disabled?: boolean }) {
  const t = useTheme();
  const fb = usePressFeedback({ disabled });
  return (
    <AnimatedPressable
      onPress={onToggle}
      disabled={disabled}
      onPressIn={fb.onPressIn}
      onPressOut={fb.onPressOut}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      style={{ gap: space.m, ...fb.style }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Title>{label}</Title>
        {hint ? <Caption>{hint}</Caption> : null}
      </View>
      <View
        style={[
          s.toggleTrack,
          { backgroundColor: on ? t.accent : t.line },
        ]}>
        <View
          style={[
            s.toggleThumb,
            { backgroundColor: on ? t.onAccent : t.inkSoft },
            { transform: [{ translateX: on ? 18 : 0 }] },
          ]}
        />
      </View>
    </AnimatedPressable>
  );
}

const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  hint: string;
  group: "mode" | "theme";
}[] = [
  { value: "system", label: "System", hint: "Follows your phone", group: "mode" },
  { value: "light", label: "Light", hint: "Always light", group: "mode" },
  { value: "dark", label: "Dark", hint: "Always dark — Nightowl palette", group: "mode" },
  { value: "surprise", label: "Surprise me", hint: "A different theme each day", group: "mode" },
  { value: "nightowl", label: "Nightowl", hint: "Warm dark, amber glow — default", group: "theme" },
  { value: "catppuccin", label: "Catppuccin Mocha", hint: "Soft pastel dark, mauve accent", group: "theme" },
  { value: "gruvbox", label: "Gruvbox", hint: "Retro warm dark, gold accent", group: "theme" },
  { value: "tokyo-night", label: "Tokyo Night", hint: "Neon city dark, blue accent", group: "theme" },
  { value: "nord", label: "Nord", hint: "Cool arctic dark, frost-blue accent", group: "theme" },
  { value: "rust", label: "Rust", hint: "Classic dark with rust accent", group: "theme" },
];
const MODE_OPTIONS = THEME_OPTIONS.filter((o) => o.group === "mode");
const THEME_PRESETS = THEME_OPTIONS.filter((o) => o.group === "theme");

function ThemeOption({
  option,
  selected,
  onPress,
}: {
  option: (typeof THEME_OPTIONS)[number];
  selected: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const fb = usePressFeedback();
  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={fb.onPressIn}
      onPressOut={fb.onPressOut}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: space.s,
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: 12,
        borderColor: selected ? t.accent : t.line,
        backgroundColor: selected ? t.accentSoft : "transparent",
        paddingHorizontal: space.m,
        paddingVertical: space.s,
        ...fb.style,
      }}>
      <View style={{ flex: 1 }}>
        <Body>
          {option.label}
          {option.value === "surprise" ? ` — ${currentSurpriseVariant().name.toLowerCase()}` : ""}
        </Body>
        <Caption>{option.hint}</Caption>
      </View>
      <View
        style={[
          s.radio,
          {
            borderColor: selected ? t.accent : t.line,
            backgroundColor: selected ? t.accent : "transparent",
          },
        ]}
      />
    </AnimatedPressable>
  );
}

export default function Settings() {
  const t = useTheme();
  const tone = useToneProfile();
  const themePref = useThemePreference();
  const currentThemeOption = THEME_OPTIONS.find((o) => o.value === themePref) ?? THEME_OPTIONS.find((o) => o.value === "nightowl")!;
  const [themePickerOpen, setThemePickerOpen] = useState(false);
  // T-216 toggles — meta-backed, default on (absence = on = pre-T-216 behavior).
  const [crashOn, setCrashOn] = useState(true);
  const [confidenceOn, setConfidenceOn] = useState(true);
  const [prefs, setPrefs] = useState<PreferenceVector>(emptyPreference());
  const [poll, setPoll] = useState<Poll | null>(null);
  // T-076: a 2s echo after answering — the answer visibly lands somewhere.
  const [pollNote, setPollNote] = useState<string | null>(null);
  const pollNoteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [retagging, setRetagging] = useState(false);
  const [retagProgress, setRetagProgress] = useState("");
  // T-076: past-tense narration under the button — the scan reports what it did.
  const [retagLine, setRetagLine] = useState("");
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  // T-284: hidden rider seam — five taps on the version footer previews the update banner.
  const updateTapCount = useRef(0);
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupMessage, setBackupMessage] = useState("");
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetError, setResetError] = useState("");
  const [restoring, setRestoring] = useState(false);
  const [pickingRestore, setPickingRestore] = useState(false);
  const [pollBusy, setPollBusy] = useState(false);
  const pollBusyRef = useRef(false);
  const citySaveRef = useRef(0);
  const retryBusyRef = useRef(false);
  const crashRef = useRef(true);
  const confidenceRef = useRef(true);
  const [restoreCandidate, setRestoreCandidate] = useState<{ uri: string; name: string } | null>(null);
  // T-282: multiple backups found in the picked folder → let the user choose.
  const [restoreChoices, setRestoreChoices] = useState<{ uri: string; name: string }[] | null>(null);
  const [confirmingRestore, setConfirmingRestore] = useState(false);
  const [funnel, setFunnel] = useState<Partial<Record<FunnelEvent, number>>>({});
  const [city, setCity] = useState("");
  const [cityDraft, setCityDraft] = useState("");
  const [cityEditing, setCityEditing] = useState(false);
  const [cityBusy, setCityBusy] = useState(false);
  const [cityNote, setCityNote] = useState("");
  const [hasGarments, setHasGarments] = useState(false);
  // T-207/T-251: show the real tagging model status (and a retry when it fell
  // back). Never claim "active" until the encoder probe has actually loaded.
  const [taggerHealth, setTaggerHealth] = useState(() => getTaggerHealth());
  // Start hidden for a real ONNX tagger: never paint "active" before the probe.
  const [taggerProbing, setTaggerProbing] = useState(() => {
    const health = getTaggerHealth();
    return health.name !== "mock" && typeof getVisionTagger().checkHealth === "function";
  });
  const taggerProbedRef = useRef(false);
  const cancelRef = useRef(false);

  async function refreshTaggerHealth(): Promise<void> {
    const health = getTaggerHealth();
    const tagger = getVisionTagger();
    if (health.name === "mock" || typeof tagger.checkHealth !== "function") {
      setTaggerHealth(health);
      return;
    }
    setTaggerProbing(true);
    try {
      await tagger.checkHealth();
    } catch {
      // checkHealth reports failure via degraded — never throw out of the probe.
    } finally {
      taggerProbedRef.current = true;
      setTaggerHealth(getTaggerHealth());
      setTaggerProbing(false);
    }
  }

  async function retryTagger() {
    if (process.env.EXPO_PUBLIC_VISION !== "onnx") return;
    if (retryBusyRef.current) return;
    retryBusyRef.current = true;
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { createOnnxTagger } = require("@/lib/onnx-tagger") as typeof import("@/lib/onnx-tagger");
      setVisionTagger(createOnnxTagger());
      taggerProbedRef.current = false;
    } catch {
      // Native module unavailable — keep whatever tagger is active.
    }
    try {
      await refreshTaggerHealth();
    } finally {
      retryBusyRef.current = false;
    }
  }

  useFocusEffect(
    useCallback(() => {
      const health = getTaggerHealth();
      if (!taggerProbedRef.current || health.degraded) {
        void refreshTaggerHealth();
      } else {
        setTaggerHealth(health);
      }
      void Promise.all([
        loadPrefs(),
        getPendingPoll(),
        getFunnel(),
        metaGet("city"),
        metaGet("crashReports"),
        metaGet("showTagConfidence"),
        listGarments(),
      ])
        .then(([next, pending, counts, storedCity, crashRaw, confRaw, garments]) => {
          setPrefs(next);
          setPoll(pending);
          setFunnel(counts);
          setCity(storedCity ?? "");
          crashRef.current = crashRaw !== "off";
          confidenceRef.current = confRaw !== "off";
          setCrashOn(crashRef.current);
          setConfidenceOn(confidenceRef.current);
          setHasGarments(garments.length > 0);
        })
        .catch(() => {
          // A failed poll query must not hide the learned DNA.
        });
    }, []),
  );

  async function answer(pending: Poll, choice: string, label: string) {
    if (pollBusyRef.current) return;
    pollBusyRef.current = true;
    setPollBusy(true);
    try {
      const next = await answerPoll(pending, choice);
      await bumpFunnel("poll_answered");
      setPrefs(next);
      setPoll(null);
      setFunnel(await getFunnel());
      void Haptics.selectionAsync();
      // T-076: echo the actual answer — never a generic "noted".
      setPollNote(voice("narrate_poll", tone, `poll-${pending.day}`).replace("{label}", label.toLowerCase()));
      if (pollNoteTimer.current) clearTimeout(pollNoteTimer.current);
      pollNoteTimer.current = setTimeout(() => setPollNote(null), 2000);
    } catch {
      // Keep the poll on screen if the local write failed.
    } finally {
      pollBusyRef.current = false;
      setPollBusy(false);
    }
  }

  async function retagAll() {
    if (retagging || restoring || pickingRestore) return;
    // T-234: a degraded tagger (T-207) would overwrite real model tags with
    // placeholder tags — refuse and keep the honest existing status line.
    const health = getTaggerHealth();
    if (health.degraded && health.name !== "mock") {
      logWarn("scan", "re-scan blocked: tagger degraded (placeholder fallback active)");
      setRetagLine("On-device model failed — using placeholder tags.");
      return;
    }
    cancelRef.current = false;
    setRetagging(true);
    setRetagLine("");
    const scanStart = Date.now();
    let correctionsKept = 0;
    let skipped = 0;
    try {
      log("scan", "re-scan requested");
      const garments = await listGarments();
      log("scan", `loaded ${garments.length} garments`);
      const tagger = getVisionTagger();
      let done = 0;
      for (const g of garments) {
        if (cancelRef.current) {
          log("scan", "cancelled by user");
          break;
        }
        done++;
        const label = `${done}/${garments.length}`;
        setRetagProgress(label);
        if (!g.photoRef) {
          log("scan", `${label} skip id=${g.id}: no photo`);
          continue;
        }
        const itemStart = Date.now();
        log(
          "scan",
          `${label} start id=${g.id} slot=${g.attrs.slot} source=${g.originalRef ? "original" : "stored"}`,
        );
        try {
          const source = g.originalRef ?? g.photoRef;
          const seg = await withTimeout(
            segmentGarment(source, g.id),
            ITEM_TIMEOUT,
            `cutout ${label}`,
          );
          const modelAttrs = await withTimeout(
            tagger.tag(seg.cutoutUri),
            ITEM_TIMEOUT,
            `tag ${label}`,
          );
          // T-115/T-117: refresh the silhouette from this scan's mask; a
          // fallback scan (no usable mask) clears the stale profile.
          if (seg.silhouette) modelAttrs.silhouette = seg.silhouette;
          else delete modelAttrs.silhouette;
          // T-150: refresh accessory statement mass the same way — good mask
          // recomputes it, fallback/non-accessory clears the stale read.
          if (seg.silhouette && modelAttrs.slot === "accessory" && modelAttrs.chroma != null) {
            const areaNorm = Math.min(1, seg.coverage / 0.35);
            modelAttrs.statement =
              Math.round(Math.min(1, areaNorm * modelAttrs.chroma) * 100) / 100;
          } else {
            delete modelAttrs.statement;
          }
          const attrs = applyCorrections(modelAttrs, g.corrections);
          // T-175: retagAll used to drop the fresh embedding on upsert —
          // re-scanned items kept NULL embedding, so the pair strip / style
          // register / coherence stayed silent even after a re-scan. Capture
          // lastEmbedding right after tag() (later calls clear it) and
          // persist it; keep the row's old embedding if the tagger produced
          // none (mock path).
          const embedding = (tagger as { lastEmbedding?: string }).lastEmbedding ?? g.embedding;
          // T-189-followup: the segment+tag can outlive user actions —
          // re-read the CURRENT row before upserting or a delete gets
          // resurrected and a concurrent edit overwritten with snapshot
          // data. Skip deleted items; keep fresh reads only for rows that
          // still exist.
          const current = await getGarment(g.id);
          if (!current) {
            // Deleted while we tagged — never resurrect it.
            skipped++;
            log("scan", `${label} skipped — item deleted during re-scan`);
            continue;
          }
          if (g.corrections.length > 0) {
            log("scan", `${label} re-applied ${g.corrections.length} user correction(s)`);
            correctionsKept += g.corrections.length;
          }
          await upsertGarment({
            ...current,
            attrs: applyCorrections(modelAttrs, current.corrections),
            photoRef: seg.cutoutUri,
            originalRef: current.originalRef ?? source,
            ...(embedding ? { embedding } : {}),
          });
          // T-076: past-tense per item — what it checked, what changed.
          setRetagLine(
            voice("narrate_rescan_item", tone, g.id)
              .replace("{done}", String(done))
              .replace("{total}", String(garments.length))
              .replace("{color}", attrs.colors[0] ?? "piece")
              .replace("{slot}", g.attrs.slot)
              .replace("{new}", attrs.slot),
          );
          log(
            "scan",
            `${label} saved slot=${attrs.slot} subtype=${attrs.subtype ?? "-"} cov=${seg.coverage.toFixed(2)} in ${Date.now() - itemStart}ms`,
          );
        } catch (err) {
          // Keep the old tags for this item, but leave the reason on screen.
          logError("scan", `${label} FAILED after ${Date.now() - itemStart}ms: ${errorText(err)}`);
        }
      }
      // T-076: honest finish line — real count, real seconds, corrections
      // sentence only when corrections exist and were preserved. A canceled
      // scan never claims the full wardrobe was re-checked.
      const checked = done;
      const secs = Math.max(1, Math.round((Date.now() - scanStart) / 1000));
      if (cancelRef.current) {
        setRetagLine(
          voice("narrate_rescan_stopped", tone, "stopped")
            .replace("{done}", String(checked))
            .replace("{total}", String(garments.length)),
        );
      } else {
        const doneLine = voice("narrate_rescan_done", tone, "done")
          .replace("{n}", String(checked))
          .replace("{sec}", String(secs));
        setRetagLine(
          correctionsKept > 0
            ? `${doneLine} ${voice("narrate_rescan_corrections", tone, "corrections").replace("{k}", String(correctionsKept))}`
            : doneLine,
        );
      }
      // Full wardrobe re-tagged — a quiet success tap, skipped if cancelled.
      if (!cancelRef.current) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      log("scan", `finished in ${Date.now() - scanStart}ms`);
    } catch (err) {
      logError("scan", `aborted: ${errorText(err)}`);
    } finally {
      setRetagging(false);
    }
  }

  async function saveBackup() {
    if (backupBusy || restoring || pickingRestore) return;
    setBackupBusy(true);
    setBackupMessage("");
    try {
      const result = await exportBackup();
      if (result.cancelled) {
        setBackupMessage("Backup cancelled.");
        return;
      }
      const summary = `${result.fileName} · ${formatBackupSize(result.bytes ?? 0)} · ${result.garmentCount} pieces, ${result.photoCount} photos.`;
      setBackupMessage(result.shared ? `Backup ready: ${summary} Choose where to save it.` : `Saved ${summary}`);
      log("backup", `saved ${result.fileName} (${result.bytes} bytes)`);
    } catch (err) {
      logError("backup", `failed: ${errorText(err)}`);
      // Strangers read this, not the log — details stay in the scan log.
      setBackupMessage("Backup failed — try again. Details are in the scan log.");
    } finally {
      setBackupBusy(false);
    }
  }

  /** T-282: decode a SAF/content URI to its display filename. */
  function backupLabel(uri: string): string {
    const raw = uri.split("/").pop() ?? "";
    let name = raw;
    try {
      name = decodeURIComponent(raw);
    } catch {
      // keep raw
    }
    return name.split(":").pop() ?? name;
  }

  /** T-282: best-effort recursive SAF scan (depth 2, ≤50 files) — share-sheet
   * backups often land in subfolders; unreadable children are skipped. */
  async function listBackupsIn(
    uri: string,
    depth: number,
    out: { uri: string; name: string }[],
    seen: Set<string>,
  ): Promise<void> {
    if (depth < 0 || out.length >= 50 || seen.size > 30) return;
    let listing: string[];
    try {
      listing = await FileSystem.readDirectoryAsync(uri);
    } catch {
      return;
    }
    for (const child of listing) {
      if (out.length >= 50) break;
      const name = backupLabel(child);
      if (/^styleme-backup-.*\.zip$/i.test(name)) {
        out.push({ uri: child, name });
        continue;
      }
      if (depth > 0 && !seen.has(child)) {
        seen.add(child);
        await listBackupsIn(child, depth - 1, out, seen);
      }
    }
  }

  async function pickRestore() {
    if (restoring || pickingRestore || backupBusy || retagging) return;
    // T-282: SAF directory picker is Android 11+ only — don't offer a retry
    // for a capability that can never work on this platform.
    if (Platform.OS !== "android" || Number(Platform.Version) < 30) {
      setBackupMessage("Restore is available on Android 11+.");
      return;
    }
    setPickingRestore(true);
    setRestoreChoices(null);
    setBackupMessage("");
    try {
      const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permission.granted) return;
      const candidates: { uri: string; name: string }[] = [];
      await listBackupsIn(permission.directoryUri, 2, candidates, new Set([permission.directoryUri]));
      candidates.sort((a, b) => b.name.localeCompare(a.name));
      if (candidates.length === 0) {
        setBackupMessage("No StyleMe backup found in that folder.");
        return;
      }
      if (candidates.length === 1) {
        setRestoreCandidate(candidates[0]!);
        setConfirmingRestore(true);
        return;
      }
      // T-282: several backups — newest first, let the user pick (no auto-pick).
      setRestoreChoices(candidates);
    } catch (err) {
      logError("backup", `restore pick failed: ${errorText(err)}`);
      setBackupMessage("Couldn't open that folder — try again. Details are in the scan log.");
    } finally {
      setPickingRestore(false);
    }
  }

  async function doRestore() {
    if (restoring || retagging || backupBusy || pickingRestore) return;
    const candidate = restoreCandidate;
    setConfirmingRestore(false);
    setRestoreCandidate(null);
    if (!candidate) return;
    setRestoring(true);
    setBackupMessage("");
    try {
      const b64 = await FileSystem.readAsStringAsync(candidate.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const result = await restoreBackup(base64ToBytes(b64));
      log(
        "backup",
        `restored ${result.garmentCount} garments, ${result.photoCount} photos, ${result.wearCount} wears from ${result.restoredFrom}`,
      );
      setBackupMessage(
        `Restored ${result.garmentCount} pieces, ${result.photoCount} photos, ${result.wearCount} wears.`,
      );
      // Refresh the DNA screen from the restored local state.
      const [next, counts, storedCity, garments] = await Promise.all([
        loadPrefs(),
        getFunnel(),
        metaGet("city"),
        listGarments(),
      ]);
      setPrefs(next);
      setFunnel(counts);
      setCity(storedCity ?? "");
      setHasGarments(garments.length > 0);
    } catch (err) {
      logError("backup", `restore failed: ${errorText(err)}`);
      setBackupMessage(
        "Couldn't restore that backup — it may be damaged or from a newer version. Details are in the scan log.",
      );
    } finally {
      setRestoring(false);
    }
  }

  function closeCityEditor() {
    citySaveRef.current++;
    setCityEditing(false);
    setCityDraft("");
    setCityBusy(false);
  }

  async function saveCity() {
    const trimmed = cityDraft.trim();
    if (trimmed.length === 0) {
      setCityNote("Type a city name first.");
      return;
    }
    setCityBusy(true);
    const token = ++citySaveRef.current;
    const coords = await resolveCityWeather(trimmed);
    if (token !== citySaveRef.current) return; // cancelled via closeCityEditor
    try {
      if (coords) {
        await metaSet("city", trimmed);
        if (token !== citySaveRef.current) return;
        setCity(trimmed);
        setCityNote(`Weather now follows ${trimmed}.`);
        closeCityEditor();
      } else {
        const kept = city.trim();
        setCityNote(
          kept
            ? `Couldn't find "${trimmed}" — still following ${kept}.`
            : `Couldn't find "${trimmed}" — weather stays an offline guess.`,
        );
      }
    } catch {
      setCityNote("Couldn't save that city — try again.");
    } finally {
      if (token === citySaveRef.current) setCityBusy(false);
    }
  }

  function cancelRetag() {
    cancelRef.current = true;
    log("scan", "cancel requested");
  }

  // --- T-216 settings handlers -------------------------------------------------

  /** Theme tap: applies immediately (the re-render IS the live preview) and persists. */
  function pickTheme(p: ThemePreference) {
    if (p === themePref) return;
    void setThemePreference(p);
    void Haptics.selectionAsync();
  }

  async function toggleCrash() {
    if (restoring) return;
    const next = !crashRef.current;
    crashRef.current = next;
    setCrashOn(next);
    void Haptics.selectionAsync();
    // Runtime-correct both ways: ON starts the SDK now, OFF stops it now.
    await setCrashReporting(next);
    try {
      await metaSet("crashReports", next ? "on" : "off");
    } catch {
      // In-session toggle still applies; next launch re-defaults to on.
    }
  }

  async function toggleConfidence() {
    if (restoring) return;
    const next = !confidenceRef.current;
    confidenceRef.current = next;
    setConfidenceOn(next);
    void Haptics.selectionAsync();
    try {
      await metaSet("showTagConfidence", next ? "on" : "off");
    } catch {
      // In-session display still applies; next launch re-defaults to on.
    }
  }

  async function reset() {
    if (restoring || retagging) return;
    setConfirmingReset(false);
    setResetError("");
    const fresh = emptyPreference();
    try {
      // T-129: write-first — the screen only shows a reset that persisted.
      await savePrefs(fresh);
      await metaSet("explore", "{}");
      setPrefs(fresh);
      // T-130: best-effort shadow-store reset — the worker must forget too
      // or a future cloud rec would contradict this reset. Idempotent.
      void enqueueLearningReset();
    } catch (err) {
      logError("dna", `reset failed: ${errorText(err)}`);
      setResetError("Couldn't reset — try again. Details are in the scan log.");
    }
  }

  return (
    <Screen>
      <Scroll keyboardShouldPersistTaps="handled">
        <Display>Settings</Display>

        {/* T-216/T-291: theme first — system modes as quick toggles above a
            dropdown of all modes + named palettes (10 options). */}
        <Card style={{ gap: space.s }}>
          <Caption>Theme</Caption>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.s }}>
            {MODE_OPTIONS.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                selected={themePref === option.value}
                onPress={() => pickTheme(option.value)}
              />
            ))}
          </View>
          <AnimatedPressable
            onPress={() => setThemePickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Theme: ${currentThemeOption.label}. Change theme`}
            style={[s.themeSelect, { backgroundColor: t.surfaceAlt, borderColor: t.line }]}>
            <View style={{ flex: 1 }}>
              <Body>{currentThemeOption.label}</Body>
              <Caption>{currentThemeOption.hint}</Caption>
            </View>
            <Caption>Change ▾</Caption>
          </AnimatedPressable>
        </Card>
        <Modal
          visible={themePickerOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setThemePickerOpen(false)}>
          <View style={s.themeModalRoot}>
            <Pressable
              style={[StyleSheet.absoluteFill, { backgroundColor: t.overlayStrong }]}
              onPress={() => setThemePickerOpen(false)}
              accessibilityRole="button"
              accessibilityLabel="Close theme picker"
            />
            <View style={[s.themeModalSheet, { backgroundColor: t.surface, borderColor: t.line }]}>
              <Title>Choose theme</Title>
              <ScrollView
                style={{ maxHeight: 460 }}
                showsVerticalScrollIndicator
                persistentScrollbar
                contentContainerStyle={{ gap: space.s }}>
                <Caption>Modes</Caption>
                {MODE_OPTIONS.map((option) => (
                  <ThemeOption
                    key={option.value}
                    option={option}
                    selected={themePref === option.value}
                    onPress={() => {
                      pickTheme(option.value);
                      setThemePickerOpen(false);
                    }}
                  />
                ))}
                <Caption>Themes</Caption>
                {THEME_PRESETS.map((option) => (
                  <ThemeOption
                    key={option.value}
                    option={option}
                    selected={themePref === option.value}
                    onPress={() => {
                      pickTheme(option.value);
                      setThemePickerOpen(false);
                    }}
                  />
                ))}
              </ScrollView>
              <Btn label="Close" variant="ghost" onPress={() => setThemePickerOpen(false)} />
            </View>
          </View>
        </Modal>

        <Card style={{ gap: space.m }}>
          <Toggle
            on={crashOn}
            disabled={restoring}
            onToggle={() => void toggleCrash()}
            label="Crash reports"
            hint="Helps us fix bugs faster. Never sends your photos or personal data."
          />
        </Card>

        <Card style={{ gap: space.m }}>
          <Toggle
            on={confidenceOn}
            disabled={restoring}
            onToggle={() => void toggleConfidence()}
            label="Tag confidence"
            hint="Shows how sure the on-device model is about each tag."
          />
        </Card>

        <Card style={{ gap: space.s }}>
          <Caption>Your closet lives on this phone.</Caption>
          <Btn
            label="Save a backup"
            onPress={() => void saveBackup()}
            loading={backupBusy}
            disabled={restoring || pickingRestore || retagging}
          />
          <Btn
            label="Restore from backup"
            variant="ghost"
            onPress={() => void pickRestore()}
            loading={restoring || pickingRestore}
            disabled={backupBusy || retagging}
          />
          {backupMessage ? <Caption>{backupMessage}</Caption> : null}
          {restoreChoices && restoreChoices.length > 0 ? (
            <>
              <Caption>Choose a backup:</Caption>
              {restoreChoices.map((c) => (
                <Btn
                  key={c.uri}
                  label={c.name}
                  variant="ghost"
                  onPress={() => {
                    setRestoreChoices(null);
                    setRestoreCandidate(c);
                    setConfirmingRestore(true);
                  }}
                />
              ))}
              <Btn label="Cancel" variant="ghost" onPress={() => setRestoreChoices(null)} />
            </>
          ) : null}
          <Caption>
            Local insurance, not sync. Restore from a backup after a reinstall — it replaces what&apos;s
            on this phone.
          </Caption>
        </Card>

        <Btn
          label="Reset what I've learned"
          variant="danger"
          disabled={restoring || retagging}
          onPress={() => setConfirmingReset(true)}
        />
        {resetError ? <Caption>{resetError}</Caption> : null}

        {/* The learned-taste section the tab used to be. */}
        <Title>Style DNA</Title>
        <Caption>
          Learned from {prefs.n} pick{prefs.n === 1 ? "" : "s"}. Transparent and resettable.
        </Caption>

        {poll && (
          <Card style={{ gap: space.m, borderColor: t.accent }}>
            <Caption>{voice("poll_invite", tone, `poll-${poll.day}`)}</Caption>
            <Title>{poll.question}</Title>
            <View style={{ flexDirection: "row", gap: space.s }}>
              {poll.options.map((option) => (
                <Btn
                  key={option.key}
                  label={option.label}
                  variant="ghost"
                  disabled={pollBusy}
                  onPress={() => void answer(poll, option.key, option.label)}
                />
              ))}
            </View>
            {pollNote ? <Caption>{pollNote}</Caption> : null}
          </Card>
        )}

        <Card style={{ gap: space.m }}>
          <Caption>Colors you reach for</Caption>
          <Bars data={prefs.colors} swatches />
        </Card>

        <Card style={{ gap: space.m }}>
          <Caption>Fits</Caption>
          <Bars data={prefs.fits} />
        </Card>

        <Card style={{ gap: space.m }}>
          <Caption>Patterns</Caption>
          <Bars data={prefs.patterns} />
        </Card>

        <Card style={{ gap: space.s }}>
          <Caption>Formality center</Caption>
          <Title>{prefs.formalityCenter.toFixed(1)} / 5</Title>
          <Caption>1 = street, 5 = formal. Drifts with your picks.</Caption>
        </Card>

        <Card style={{ gap: space.s }}>
          <Caption>Weather city</Caption>
          <Title>{city || "Not set"}</Title>
          {cityNote ? <Caption>{cityNote}</Caption> : null}
          {cityEditing ? (
            <>
              <TextInput
                value={cityDraft}
                onChangeText={setCityDraft}
                placeholder="City name"
                placeholderTextColor={t.inkFaint}
                accessibilityLabel="City name"
                style={[
                  s.cityInput,
                  { backgroundColor: t.surface, borderColor: t.line, color: t.ink },
                ]}
                autoFocus
              />
              <View style={{ flexDirection: "row", gap: space.s, alignSelf: "stretch" }}>
                <Btn
                  label={cityBusy ? "Checking…" : "Save city"}
                  onPress={() => void saveCity()}
                  loading={cityBusy}
                />
                <Btn label="Cancel" variant="ghost" onPress={closeCityEditor} />
              </View>
            </>
          ) : (
            <TextLink
              label="Change city"
              onPress={() => {
                setCityDraft(city);
                setCityNote("");
                setCityEditing(true);
              }}
            />
          )}
        </Card>

        {hasGarments && (
          <>
            <Btn
              label={
                retagging
                  ? `Re-scanning ${retagProgress}…`
                  : "Re-scan wardrobe tags"
              }
              variant="ghost"
              onPress={() => void retagAll()}
              loading={retagging}
              disabled={
                (taggerHealth.degraded && taggerHealth.name !== "mock") || restoring || pickingRestore
              }
            />
            {retagging && <Btn label="Cancel scan" variant="ghost" onPress={cancelRetag} />}
            <Caption>Applies the latest on-device model to clothes you already added.</Caption>
            {retagLine ? <Caption>{retagLine}</Caption> : null}
          </>
        )}
        <Card style={{ gap: space.s }}>
          <Caption>Tagging model</Caption>
          {!taggerProbing && (
            <Caption>
              {taggerHealth.degraded
                ? "On-device model failed — using placeholder tags."
                : taggerHealth.name === "mock"
                  ? "Demo tagger active — tags are placeholders."
                  : "On-device model active."}
            </Caption>
          )}
          {process.env.EXPO_PUBLIC_VISION === "onnx" &&
          !taggerProbing &&
          (taggerHealth.degraded || taggerHealth.name === "mock") ? (
            <Btn label="Retry model load" variant="ghost" onPress={() => void retryTagger()} />
          ) : null}
        </Card>

        {/* T-216: quiet version footer — the "what am I running" for test
            riders and support triage. T-284: five taps previews the update
            banner (hidden rider seam — no visible test button in the beta). */}
        <Pressable
          onPress={() => {
            updateTapCount.current += 1;
            if (updateTapCount.current >= 5) {
              updateTapCount.current = 0;
              void previewUpdate();
            }
          }}>
          <Caption>
            StyleMe v{Constants.expoConfig?.version ?? "?"} (build {Constants.nativeAppVersion ?? "?"}) ·{" "}
            {Platform.OS}
          </Caption>
        </Pressable>

        {/* Debug chrome is tucked away; the pullable styleme.log is the
            release-test source of truth (docs/TESTING.md). */}
        {diagnosticsOpen ? (
          <>
            <Card style={{ gap: space.xs }}>
              <Caption>Beta funnel — local counts only</Caption>
              {FUNNEL_ORDER.map((key) => (
                <Caption key={key}>
                  {key.replaceAll("_", " ")}: {funnel[key] ?? 0}
                </Caption>
              ))}
            </Card>
            {/* T-144: dev-only — a stranger tapping Diagnostics must not see
                a "send a fake crash" button in the public beta. */}
            {__DEV__ && (
              <Card>
                <Caption>Crash reports (Sentry)</Caption>
                <Btn
                  label="Send test error"
                  variant="ghost"
                  onPress={() => {
                    const err = new Error(`Sentry test error ${Date.now()}`);
                    logError("app", `sentry test error: ${errorText(err)}`);
                    Sentry.captureException(err);
                  }}
                />
              </Card>
            )}
            <ScanLog limit={40} title="Diagnostics" />
            <TextLink label="Hide diagnostics" onPress={() => setDiagnosticsOpen(false)} />
          </>
        ) : (
          <TextLink label="Diagnostics" onPress={() => setDiagnosticsOpen(true)} />
        )}
      </Scroll>
      <Confirm
        visible={confirmingReset}
        title="Reset what I've learned?"
        body="Your picks, learned taste, and poll answers are cleared. Your clothes, photos, and corrections stay on this phone."
        confirmLabel="Reset"
        danger
        onConfirm={() => void reset()}
        onCancel={() => setConfirmingReset(false)}
      />
      <Confirm
        visible={confirmingRestore}
        title="Restore from backup?"
        body={`This replaces your wardrobe, photos, wear history, and learned taste on this phone with ${restoreCandidate?.name ?? "the backup"}.`}
        confirmLabel="Restore"
        danger
        onConfirm={() => void doRestore()}
        onCancel={() => {
          setConfirmingRestore(false);
          setRestoreCandidate(null);
        }}
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.s },
  dot: { width: 12, height: 12, borderRadius: 6 },
  track: { flex: 1, height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
  toggleTrack: {
    width: 44,
    height: 26,
    borderRadius: 13,
    padding: 3,
    justifyContent: "center",
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
  },
  cityInput: {
    alignSelf: "stretch",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    fontSize: 16,
  },
  themeSelect: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.s,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
  },
  themeModalRoot: { flex: 1, justifyContent: "center", padding: space.l },
  themeModalSheet: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: space.l,
    gap: space.m,
    maxHeight: "85%",
  },
});
