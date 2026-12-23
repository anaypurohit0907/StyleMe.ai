import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInDown, useReducedMotion } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useFocusEffect, useRouter } from "expo-router";
import type { ColorName, Garment, Occasion, ScoredOutfit } from "@styleme/schema";
import { paletteSwatch, radius, space } from "@styleme/design";
import { Btn, Caption, Card, Confirm, Display, Empty, Screen, Scroll, Title } from "@/components/ui";
import { OccasionPicker } from "@/components/occasion-picker";
import { OutfitBadge, Toast, WhyPanel } from "@/components/why-panel";
import { UpdateBanner } from "@/components/update-banner";
import { bumpFunnel, listGarments, logSuggestion, logWear, metaGet, metaSet, undoWear, upsertGarment } from "@/lib/db";
import { depthRead, unlockPhrase } from "@/lib/wardrobe-depth";
import { onAuthLocked } from "@/lib/api";
import { useToneProfile, voice } from "@/lib/tone";
import { errorText, logError } from "@/lib/pipeline-log";
import { useTheme } from "@/lib/theme";
import {
  OCCASION_PHRASE,
  currentClock,
  defaultOccasion,
  emptyHistory,
  parseOccasionHistory,
  parseStoredOccasion,
  recordOccasionPick,
  type OccasionClock,
  type OccasionHistory,
} from "@/lib/occasion";
import { drain, enqueueLearn, enqueueWardrobe } from "@/lib/sync-queue";
import {
  claimStreakCelebration,
  getWearCount,
  getWearStreak,
  getWeather,
  isStreakMilestone,
  loadExplore,
  loadPrefs,
  recommendLocal,
  recordPick,
  resetDeviceIdentity,
  saveExplore,
  savePrefs,
  sessionTargetOrNull,
  type LocalToday,
  type Weather,
  type WearStreak,
} from "@/lib/local";

/** React purity lint: keep the impure clock call out of the component body. */
const nowMs = () => Date.now();

/** T-199: persisted pick record (meta `lastPick`) — today's logged outfits. */
interface LastPickRecord {
  /** Outfit signatures (garmentIds joined "+", the UI's outfit identity). */
  sigs: string[];
  /** The sig of the user's first-ever wear, if it happened today. */
  firstSig: string | null;
  /** Local date string the record belongs to. */
  date: string;
}

/** T-278: pre-pick state the undo toast restores (snapshot in pick()). */
interface PickUndoSnapshot {
  sig: string;
  garmentIds: string[];
  ts: number;
  prefsBefore: Awaited<ReturnType<typeof loadPrefs>>;
  exploreBefore: Awaited<ReturnType<typeof loadExplore>>;
  lastPickBefore: string | null;
  pickedSigsBefore: string[];
  firstPickSigBefore: string | null;
  lastWornBefore: Record<string, number | null>;
}

function parseLastPick(raw: string | null): LastPickRecord | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as Partial<LastPickRecord>;
    if (
      !Array.isArray(p.sigs) ||
      !p.sigs.every((s) => typeof s === "string") ||
      (p.firstSig !== null && typeof p.firstSig !== "string") ||
      typeof p.date !== "string"
    ) {
      return null;
    }
    return { sigs: p.sigs, firstSig: p.firstSig ?? null, date: p.date };
  } catch {
    return null;
  }
}

/** T-278/T-286: pick-undo toast window (ms) — the streak celebration settles after it.
 * 12s (was 6s) gives humans and the Firebase AI rider time to tap Undo. */
const UNDO_WINDOW_MS = 12000;

/** Local day key — a pick is "today's" until the device date rolls over. */
const dateKey = () => new Date().toDateString();

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function Today() {
  const router = useRouter();
  const tone = useToneProfile();
  const t = useTheme();
  const reduce = useReducedMotion();
  const [garments, setGarments] = useState<Garment[]>([]);
  const [available, setAvailable] = useState<Garment[]>([]);
  const [occasion, setOccasion] = useState<Occasion>("casual");
  const [clock, setClock] = useState<OccasionClock>({ hour: 9, weekday: 1 });
  const [occasionHistory, setOccasionHistory] = useState<OccasionHistory>(emptyHistory);
  const [weather, setWeather] = useState<Weather>({ tempC: 18, isRaining: false });
  const [today, setToday] = useState<LocalToday | null>(null);
  const [loading, setLoading] = useState(true);
  // T-199: today's picks are day-scoped facts, not view state — persisted
  // (meta `lastPick`) so the "Picked" / "Logged it." confirmation survives
  // refocus / shuffle / occasion reloads, and a same-day re-pick of an
  // already-logged outfit is a no-op (the old behavior double-recorded
  // wear + learn).
  const [pickedSigs, setPickedSigs] = useState<string[]>([]);
  const [firstPickSig, setFirstPickSig] = useState<string | null>(null);
  // Sync claim for fast double-taps (render state commits are async): the
  // pick guard below reads this, not the state.
  const claimedRef = useRef<Set<string>>(new Set());
  // T-274: monotonically increasing load request id — overlapping loads
  // (rapid Shuffle / occasion switch / focus) ignore their writes + logs when
  // a newer request has started. Plus a short reject-shuffle throttle so a
  // rapid tap burst queues one learn event, not N.
  const loadSeqRef = useRef(0);
  const shuffleAtRef = useRef(0);
  const [streak, setStreak] = useState<WearStreak>({ days: 0 });
  const [seed, setSeed] = useState(0);
  const [name, setName] = useState<string | null>(null);
  // T-067: onboarding size guess (clamped 10–60) or null — no invented target.
  const [target, setTarget] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const [error, setError] = useState(false);
  // T-059: worker registration is locked (403 registration_locked). Offer the
  // consent-gated recovery once per session — never auto-reset.
  const [reconnect, setReconnect] = useState(false);
  const reconnectDismissed = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // T-278: one-shot guard for the pick-undo (a double-tap on Undo must not
  // run the reversal twice) + the delayed streak-celebration timer.
  const pickUndoRef = useRef(false);
  const celebrateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const occasionInitialized = useRef(false);

  useEffect(() => {
    return onAuthLocked(() => {
      if (!reconnectDismissed.current) setReconnect(true);
    });
  }, []);

  async function confirmReconnect() {
    setReconnect(false);
    // Local wardrobe/prefs stay; the old worker identity is abandoned and a
    // fresh device id registers on the next drain — retry the queue once.
    await resetDeviceIdentity();
    void drain();
  }

  const load = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    const stale = () => seq !== loadSeqRef.current;
    setLoading(true);
    setError(false);
    try {
      // T-199/T-223: restore today's picks FIRST — the confirmation and the
      // "Picked" buttons survive refocus / shuffle / occasion reloads, and
      // claimedRef never empties while a same-day pick exists (no refocus-tap
      // double-record window). Clear only when there is no same-day record.
      const stored = parseLastPick(await metaGet("lastPick"));
      if (stale()) return;
      if (stored && stored.date === dateKey()) {
        setPickedSigs(stored.sigs);
        setFirstPickSig(stored.firstSig);
        claimedRef.current = new Set(stored.sigs);
      } else {
        setPickedSigs([]);
        setFirstPickSig(null);
        claimedRef.current = new Set();
      }
      const all = await listGarments();
      if (stale()) return;
      const free = all.filter((g) => g.status === "available");
      setGarments(all);
      setAvailable(free);
      const w = await getWeather();
      if (stale()) return;
      setWeather(w);
      const nowClock = currentClock(w);
      setClock(nowClock);
      if (!occasionInitialized.current) {
        // Hydrate once per mount so a focus reload never races a fresh pick's
        // meta writes and reverts the user's choice.
        const history = parseOccasionHistory(
          await metaGet("occasionRecent"),
          await metaGet("occasionFreq"),
        );
        if (stale()) return;
        setOccasionHistory(history);
        const storedOccasion = parseStoredOccasion(await metaGet("lastOccasion"));
        if (stale()) return;
        const nextOccasion = storedOccasion ?? defaultOccasion(nowClock, history);
        occasionInitialized.current = true;
        if (nextOccasion !== occasion) setOccasion(nextOccasion);
      }
      const nextName = await metaGet("name");
      if (stale()) return;
      setName(nextName);
      setTarget(await sessionTargetOrNull());
      setStreak(await getWearStreak());
      if (stale()) return;
      if (free.length >= 3) {
        const result = await recommendLocal(free, occasion, w, seed);
        // T-274: a slower earlier request must never overwrite the latest
        // outfits or log a duplicate suggestion.
        if (stale()) return;
        // Keep the result even when a never-mix rule emptied it — the skip
        // line ("skipped rust + pink — you said never") must survive.
        const keep = result.outfits.length > 0 || result.skippedNeverMix.length > 0;
        setToday(keep ? result : null);
        if (keep) {
          // T-074: best-effort logging must never hide valid outfits — a
          // local logging/queue failure is not an engine failure.
          try {
            // Learning loop: record the offer locally, then ship it + the
            // wardrobe snapshot to the worker when connectivity allows.
            await logSuggestion(result.outfits, null, result.context);
            await enqueueWardrobe(all, nowMs());
            void drain();
          } catch {
            // Logged queue is best-effort; the outfits stay on screen.
          }
        }
      } else {
        setToday(null);
      }
    } catch {
      if (stale()) return;
      setToday(null);
      // Engine/data failure is not "need more pieces" — say so honestly.
      setError(true);
    } finally {
      if (!stale()) setLoading(false);
    }
  }, [occasion, seed]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
    };
  }, []);

  function showToast(message: string, undo?: () => void, ms = 6000) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, undo });
    toastTimer.current = setTimeout(() => setToast(null), ms);
  }

  /**
   * Never-mix a color pair (long-press on a reason). Saved to prefs, the
   * engine hard-filters it from now on, and the toast offers an undo.
   */
  async function neverMix(pair: [ColorName, ColorName]) {
    const [colorA, colorB] = pair;
    try {
      const prefs = await loadPrefs();
      const dup = prefs.neverMix.some(
        (m) =>
          (m.colorA === colorA && m.colorB === colorB) ||
          (m.colorA === colorB && m.colorB === colorA),
      );
      if (dup) {
        showToast(`Already skipping ${colorA} + ${colorB} combos.`);
        return;
      }
      await savePrefs({ ...prefs, neverMix: [...prefs.neverMix, { colorA, colorB }] });
      void load();
      showToast(`Never mixing ${colorA} + ${colorB} again.`, async () => {
        try {
          const p = await loadPrefs();
          await savePrefs({
            ...p,
            neverMix: p.neverMix.filter(
              (m) =>
                !(
                  (m.colorA === colorA && m.colorB === colorB) ||
                  (m.colorA === colorB && m.colorB === colorA)
                ),
            ),
          });
          void load();
        } catch (err) {
          logError("today", `never-mix undo failed: ${errorText(err)}`);
        }
      });
    } catch (err) {
      logError("today", `never-mix failed: ${errorText(err)}`);
      showToast("Couldn't save that rule — try again. Details are in the scan log.");
    }
  }

  /** Last-resort recovery when never-mix rules filter every candidate. */
  async function undoLastNeverMix() {
    try {
      const prefs = await loadPrefs();
      if (prefs.neverMix.length === 0) return;
      await savePrefs({ ...prefs, neverMix: prefs.neverMix.slice(0, -1) });
      void load();
    } catch (err) {
      logError("today", `undo-last-never-mix failed: ${errorText(err)}`);
      showToast("Couldn't undo that rule — try again. Details are in the scan log.");
    }
  }

  function chooseOccasion(next: Occasion) {
    setOccasion(next);
    const nextHistory = recordOccasionPick(occasionHistory, next);
    setOccasionHistory(nextHistory);
    void (async () => {
      try {
        await metaSet("lastOccasion", next);
        await metaSet("occasionRecent", JSON.stringify(nextHistory.recent));
        await metaSet("occasionFreq", JSON.stringify(nextHistory.freq));
      } catch (err) {
        logError("today", `occasion history save failed: ${errorText(err)}`);
      }
    })();
  }

  async function pick(outfit: ScoredOutfit) {
    if (!today) return;
    const offered = shownOutfits ?? [];
    const sig = outfit.garmentIds.join("+");
    // T-199: already logged today → no-op with an honest note. The sync ref
    // guards a fast double-tap (the render state has not committed yet).
    if (claimedRef.current.has(sig)) {
      showToast("Already logged today — it's resting.");
      return;
    }
    claimedRef.current.add(sig);
    try {
      const isFirstOutfit = (await getWearCount()) === 0;
      // T-278: snapshot the pre-pick writes so the undo toast can reverse
      // them — prefs + explore are full-state snapshots (restore = undo the
      // preference/explore update), lastPick is the raw stored value, the
      // wear row is keyed by (garment_ids, ts), and each garment's
      // last_worn_at is the value logWear is about to overwrite (may be a
      // T-138 manual "wearing today" stamp with no wear_log row).
      const prefsBefore = await loadPrefs();
      const exploreBefore = await loadExplore();
      const lastPickBefore = await metaGet("lastPick");
      const pickedSigsBefore = pickedSigs;
      const firstPickSigBefore = firstPickSig;
      const lastWornBefore: Record<string, number | null> = {};
      for (const g of available) lastWornBefore[g.id] = g.lastWornAt ?? null;
      const wearTs = nowMs();
      // T-132: core writes — a failure must surface, never look like a dead tap.
      await recordPick(available, outfit, offered, today.context);
      await logWear(outfit.garmentIds, occasion, wearTs);
      // T-199: make the pick a day-scoped fact — restored on the next load,
      // and it blocks a same-day re-pick of this outfit. The state updates
      // are plain (can't fail); the meta write is best-effort — if it
      // throws, the pick above still stands and only the reload restore
      // degrades (the sync ref still guards this session).
      const rec: LastPickRecord = {
        sigs: [...claimedRef.current],
        firstSig: isFirstOutfit ? sig : firstPickSig,
        date: dateKey(),
      };
      setPickedSigs(rec.sigs);
      setFirstPickSig(rec.firstSig);
      try {
        await metaSet("lastPick", JSON.stringify(rec));
      } catch (err) {
        logError("today", `pick persistence failed: ${errorText(err)}`);
      }
      // Best-effort side effects: a queue/funnel failure must not undo or
      // hide a pick that already persisted locally.
      try {
        // Learning loop: the pick is the strongest signal — queue it for the
        // worker. Log exactly what was offered (depth mode shows one card).
        await enqueueLearn({
          suggestedIds: offered.map((o) => o.garmentIds),
          pickedId: sig,
          context: today.context,
          ts: nowMs(),
        });
        await bumpFunnel("wear_logged");
        if (isFirstOutfit) await bumpFunnel("first_wear");
      } catch (err) {
        logError("today", `pick side-effects failed: ${errorText(err)}`);
      }
      // Confirmed: a short success haptic, not a celebration.
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      let nextStreak = { days: 0 };
      try {
        nextStreak = await getWearStreak();
        setStreak(nextStreak);
      } catch (err) {
        logError("today", `streak update failed: ${errorText(err)}`);
      }
      // T-278: the pick's toast carries the Undo; the streak celebration is
      // delayed past the window so a pick that gets undone is not both
      // celebrated and erased. claimStreakCelebration stays the once-per-day
      // gate — a non-milestone streak makes the timer a no-op.
      if (isStreakMilestone(nextStreak.days)) {
        celebrateTimer.current = setTimeout(() => {
          celebrateTimer.current = null;
          void (async () => {
            try {
              if (await claimStreakCelebration(nextStreak.days)) {
                await bumpFunnel("streak_milestone");
                showToast(voice("streak", tone, "streak"));
              }
            } catch (err) {
              logError("today", `streak update failed: ${errorText(err)}`);
            }
          })();
        }, UNDO_WINDOW_MS);
      }
      showToast("Wear it. Tap Undo if it was a slip.", () => {
        void undoPick({
          sig,
          garmentIds: outfit.garmentIds,
          ts: wearTs,
          prefsBefore,
          exploreBefore,
          lastPickBefore,
          pickedSigsBefore,
          firstPickSigBefore,
          lastWornBefore,
        });
      }, UNDO_WINDOW_MS);
    } catch (err) {
      // T-199: release the claim — nothing was recorded, the outfit may
      // be picked again.
      claimedRef.current.delete(sig);
      logError("today", `pick failed: ${errorText(err)}`);
      showToast("Couldn't log that one — try again. Details are in the scan log.");
    }
  }

  /**
   * T-278: reverse a just-made pick. Restores the pre-pick prefs/explore/
   * lastPick, deletes the wear row (same-ts guard; a newer wear of the same
   * garment inside the window wins), restores each garment's last_worn_at to
   * its exact pre-pick value (T-138 manual "wearing today" stamps included —
   * they have no wear_log row), re-enables the outfit, and re-recommends —
   * load() re-reads lastPick, so the restored state is what persists.
   * Known limits (beta, documented): the worker learn event already queued is
   * not compensated, and the wear_logged/first_wear funnel counters are not
   * decremented — both are best-effort signals, not user-visible state.
   */
  async function undoPick(snap: PickUndoSnapshot): Promise<void> {
    if (pickUndoRef.current) return;
    pickUndoRef.current = true;
    if (celebrateTimer.current) {
      clearTimeout(celebrateTimer.current);
      celebrateTimer.current = null;
    }
    try {
      await savePrefs(snap.prefsBefore);
      await saveExplore(snap.exploreBefore);
      await undoWear(snap.garmentIds, snap.ts, snap.lastWornBefore);
      await metaSet("lastPick", snap.lastPickBefore ?? "");
      claimedRef.current.delete(snap.sig);
      setPickedSigs(snap.pickedSigsBefore);
      setFirstPickSig(snap.firstPickSigBefore);
      try {
        setStreak(await getWearStreak());
      } catch {
        // load() below recomputes the streak; a read failure here is not
        // an undo failure (the reversal above already happened).
      }
      void load();
      showToast("Unlogged — that one's back in rotation.");
    } catch (err) {
      logError("today", `pick undo failed: ${errorText(err)}`);
      showToast("Couldn't undo that — try again. Details are in the scan log.");
    } finally {
      pickUndoRef.current = false;
    }
  }

  /**
   * "None of these? Shuffle" is the spec'd explicit-rejection moment: the
   * offered three were seen and passed over. Queue the learn event with
   * pickedId null (worker records the explore-state update), then reshuffle.
   */
  function rejectAndShuffle() {
    // T-274: rapid taps on "None of these? Shuffle" must not queue one learn
    // event per tap — throttle the rejection to one per 400ms.
    const now = nowMs();
    if (now - shuffleAtRef.current < 400) return;
    shuffleAtRef.current = now;
    if (today) {
      // Learning loop: log exactly what was OFFERED. In depth mode that is
      // the one shown card — never the two unseen near-twins.
      const offered = shownOutfits ?? [];
      void enqueueLearn({
        suggestedIds: offered.map((o) => o.garmentIds),
        pickedId: null,
        context: today.context,
        ts: nowMs(),
      });
    }
    // T-076: acknowledge the rejection — the count matches what was offered.
    showToast(
      voice(depthMode ? "narrate_shuffle_one" : "narrate_shuffle_three", tone, "shuffle"),
      undefined,
      1500,
    );
    setSeed((x) => x + 1);
  }

  const byId = new Map(garments.map((g) => [g.id, g]));
  const owned = new Set(available.map((g) => g.attrs.slot));
  const missing: string[] = [];
  if (!owned.has("shoes")) missing.push("shoes");
  if (!((owned.has("top") && owned.has("bottom")) || owned.has("dress"))) {
    missing.push("a top + bottom (or a dress)");
  }
  // T-110: a resting wardrobe (in wash / being worn / retired) is not a
  // brand-new user — name the real state instead of first-run copy.
  const resting = garments.filter((g) => g.status === "in_wash" || g.status === "in_use");
  const restingSlots = new Set(resting.map((g) => g.attrs.slot));
  // True when a slot Today is missing exists in the wardrobe but is resting.
  const missingResting =
    (!owned.has("shoes") && restingSlots.has("shoes")) ||
    (!((owned.has("top") && owned.has("bottom")) || owned.has("dress")) &&
      (restingSlots.has("top") || restingSlots.has("bottom") || restingSlots.has("dress")));
  const inWashCount = garments.filter((g) => g.status === "in_wash").length;
  const inUseCount = garments.filter((g) => g.status === "in_use").length;
  const retiredCount = garments.filter((g) => g.status === "retired").length;
  const restingParts: string[] = [];
  if (inWashCount > 0) restingParts.push(`${inWashCount} in the wash`);
  if (inUseCount > 0) restingParts.push(`${inUseCount} being worn`);
  if (retiredCount > 0) restingParts.push(`${retiredCount} retired`);
  const hasResting = inWashCount + inUseCount > 0;

  const hour = new Date().getHours();
  const partKey =
    hour < 12 ? "greeting_morning" : hour < 18 ? "greeting_afternoon" : "greeting_evening";
  const greeting = name ? `${capitalize(voice(partKey, tone))}, ${name}` : "Today";
  const bestScore = today ? Math.max(...today.outfits.map((o) => o.score)) : 0;
  // T-199: the most recent pick today drives the "Worn." card (and its
  // first-ever-wear copy) — survives reloads because it's meta-backed.
  const lastPickSig = pickedSigs[pickedSigs.length - 1];
  const lastPick = lastPickSig
    ? { sig: lastPickSig, first: firstPickSig === lastPickSig }
    : null;

  // T-067 depth register: below 15 photo'd pieces the engine's near-twin
  // options read as noise — lead with one strong look + an honest line.
  const depth = depthRead(garments, target);
  const depthMode = depth.photoPieces < 15 && (today?.outfits.length ?? 0) > 0;
  const shownOutfits = depthMode ? today?.outfits.slice(0, 1) : today?.outfits;
  /** Share of an outfit's garments that have photos — badges need ≥60%. */
  const photoCovered = (outfit: ScoredOutfit): boolean => {
    if (outfit.garmentIds.length === 0) return false;
    const withPhoto = outfit.garmentIds.filter((id) => byId.get(id)?.photoRef).length;
    return withPhoto / outfit.garmentIds.length >= 0.6;
  };

  async function seedDemo() {
    const demo = [
      { slot: "top", colors: ["white"], pattern: "solid", fit: "regular", formality: 2, season: "all", material: "light" },
      { slot: "bottom", colors: ["navy"], pattern: "solid", fit: "regular", formality: 2, season: "all", material: "medium" },
      { slot: "shoes", colors: ["white"], pattern: "solid", fit: "regular", formality: 2, season: "all", material: "medium" },
      { slot: "outerwear", colors: ["black"], pattern: "solid", fit: "regular", formality: 3, season: "cool", material: "heavy" },
      { slot: "top", colors: ["cream"], pattern: "solid", fit: "relaxed", formality: 3, season: "cool", material: "medium" },
      { slot: "bottom", colors: ["black"], pattern: "solid", fit: "slim", formality: 3, season: "all", material: "medium" },
    ] as const;
    for (let i = 0; i < demo.length; i++) {
      await upsertGarment({
        id: `demo_${i}`,
        attrs: { ...demo[i], colors: [...demo[i].colors] } as Garment["attrs"],
        status: "available",
        photoRef: "",
        addedAt: Date.now(),
        lastWornAt: null,
        corrections: [],
      });
    }
    setSeed((x) => x + 1);
  }

  return (
    <Screen>
      <Scroll>
        <View style={s.head}>
          <View style={{ flex: 1 }}>
            <Display>{greeting}</Display>
            <Caption>
              {weather.city
                ? `${weather.city} · `
                : `${voice("weather_line", tone)} · `}
              {Math.round(weather.tempC)}°
              {weather.source === "fallback" ? " · offline guess" : ""}
              {weather.isRaining ? " · rain" : ""} · {available.length} pieces ready
            </Caption>
          </View>
          <Btn label="Shuffle" variant="ghost" onPress={() => setSeed((x) => x + 1)} />
        </View>

        {/* T-284: gentle update banner — only when a newer published build exists. */}
        <UpdateBanner />

        <OccasionPicker
          value={occasion}
          onChange={chooseOccasion}
          clock={clock}
          history={occasionHistory}
          wardrobe={
            available.length > 0
              ? {
                  // T-180: the wardrobe's mean formality — occasions far from
                  // what these pieces can dress sink in the "Right now" tiles
                  // (still browsable below; nudge, not gate).
                  formalityCenter:
                    available.reduce((sum, g) => sum + g.attrs.formality, 0) /
                    available.length,
                }
              : undefined
          }
        />

        {today?.skippedNeverMix.map(([a, b]) => (
          <Caption key={`${a}|${b}`}>Skipped {a} + {b} combos — you said never.</Caption>
        ))}

        {/* T-121: disclose the least-bad fallback — one honest line, quiet tone. */}
        {today?.leastBadFallback && (shownOutfits?.length ?? 0) > 0 && (
          <Caption>
            {voice("narrate_fallback", tone, "fallback").replace(
              "{occasion}",
              OCCASION_PHRASE[occasion],
            )}
          </Caption>
        )}

        {streak.days >= 2 && (
          <Card
            style={{
              gap: space.xs,
              borderColor: isStreakMilestone(streak.days) ? t.accent : t.line,
            }}>
            <Caption>{voice("streak", tone, "streak")}</Caption>
            <Title>
              {streak.days} days in a row
            </Title>
            {/* T-076: 3rd morning — the streak was noticed (day-3 line only). */}
            {streak.days === 3 && (
              <Caption>{voice("narrate_streak_three", tone, "streak-three")}</Caption>
            )}
          </Card>
        )}

        {loading && (
          <Card style={{ alignItems: "center", gap: space.s }}>
            <ActivityIndicator color={t.accent} />
            <Caption>{voice("narrate_wake", tone)}</Caption>
          </Card>
        )}

        {!loading && error && !today && (
          <Card style={{ gap: space.s, borderColor: t.bad }}>
            <Title>Something went wrong.</Title>
            <Caption>Your wardrobe is safe on this phone — the styling pass just failed. Try again.</Caption>
            <Btn label="Try again" onPress={() => void load()} />
          </Card>
        )}

        {lastPick && (
          <Card style={{ borderColor: lastPick.first ? t.accent : t.ok }}>
            <Caption>{lastPick.first ? voice("first_outfit", tone, "first") : "Worn."}</Caption>
            <Title>{lastPick.first ? "First one's logged." : "Logged it."}</Title>
            <Caption>It rests for a couple of days so you don&apos;t repeat it.</Caption>
          </Card>
        )}

        {!loading && !today && !error && (
          <Empty
            title={
              garments.length === 0
                ? "Need a few more pieces."
                : available.length === 0
                  ? hasResting
                    ? "Your pieces are resting."
                    : "Nothing available right now."
                  : "Need a few more pieces."
            }
            body={
              available.length === 0
                ? garments.length === 0
                  ? `Add your first top, bottom, and shoes. Photos stay on your phone.\n\n${voice("narrate_first_run", tone)}`
                  : `You have ${garments.length} piece${garments.length === 1 ? "" : "s"} — ${restingParts.join(", ")}.${
                      hasResting
                        ? " They'll be back in rotation soon."
                        : " Add something new or unretire a piece in the wardrobe."
                    }`
                : missing.length > 0
                  ? missingResting
                    ? `Still missing: ${missing.join(" and ")} — in the wash. Back in rotation soon.`
                    : `Still missing: ${missing.join(" and ")}. Add those and 3 outfits appear.`
                  : __DEV__
                    ? "Those pieces don't form a complete outfit yet. Add shoes or a dress, or try the demo."
                    : "Those pieces don't form a complete outfit yet. Add shoes or a dress."
            }
            action={
              <View style={{ gap: space.s, alignSelf: "stretch" }}>
                <Btn label="Add clothes" onPress={() => router.push("/(tabs)/capture")} />
                {garments.length > 0 && available.length === 0 && (
                  <Btn
                    label="Open wardrobe"
                    variant="ghost"
                    onPress={() => router.push("/(tabs)/wardrobe")}
                  />
                )}
                {__DEV__ && <Btn label="Try a demo wardrobe" variant="ghost" onPress={() => void seedDemo()} />}
              </View>
            }
          />
        )}

        {!loading && today && today.outfits.length === 0 && (
          <Empty
            title="Nothing left to wear?"
            body="Every option here breaks one of your rules."
            action={
              <View style={{ gap: space.s, alignSelf: "stretch" }}>
                <Btn label="Undo last rule" onPress={() => void undoLastNeverMix()} />
                <Btn label="Add clothes" variant="ghost" onPress={() => router.push("/(tabs)/capture")} />
                <Btn label="Shuffle" variant="ghost" onPress={() => setSeed((x) => x + 1)} />
              </View>
            }
          />
        )}

        {shownOutfits?.map((outfit, i) => {
          const sig = outfit.garmentIds.join("+");
          const pickedToday = pickedSigs.includes(sig);
          return (
          // Staggered entrance — and the shuffle moment: new options mount
          // with fresh keys, so the reshuffle lands as a soft cascade
          // instead of an instant re-render. Reduce-motion: no cascade.
          <Animated.View
            key={sig}
            entering={reduce ? undefined : FadeInDown.duration(260).delay(i * 90)}>
            <Card style={{ gap: space.m }}>
              <View style={s.rowBetween}>
                <Caption>Option {i + 1}</Caption>
                {photoCovered(outfit) && !today?.leastBadFallback && (
                  <OutfitBadge score={outfit.score} best={bestScore} />
                )}
              </View>
              <View style={s.thumbs}>
                {outfit.garmentIds.map((id) => {
                  const g = byId.get(id);
                  if (!g)
                    return (
                      <View
                        key={id}
                        style={[s.thumb, { backgroundColor: t.surfaceAlt, borderColor: t.line }]}
                      />
                    );
                  return g.photoRef ? (
                    <Image
                      key={id}
                      source={{ uri: g.photoRef }}
                      style={[s.thumb, { borderColor: t.line }]}
                      accessibilityLabel={`Your ${g.attrs.slot}`}
                    />
                  ) : (
                    <View
                      key={id}
                      style={[
                        s.thumb,
                        {
                          backgroundColor: paletteSwatch[g.attrs.colors[0]] ?? t.surfaceAlt,
                          borderColor: t.line,
                        },
                      ]}
                    />
                  );
                })}
              </View>
              <WhyPanel
                outfit={outfit}
                byId={byId}
                onNeverMix={(pair) => void neverMix(pair)}
                fallback={today?.leastBadFallback ?? false}
              />
              {depthMode && target !== null && i === 0 && (
                <View style={{ gap: space.s }}>
                  <Caption>{voice("depth_line", tone)}</Caption>
                  {depth.unlock && <Caption>{unlockPhrase(depth)}</Caption>}
                  <Btn
                    label="Add clothes"
                    variant="ghost"
                    onPress={() => router.push("/(tabs)/capture")}
                  />
                </View>
              )}
              <Btn
                label={pickedToday ? "Picked" : "Wear this"}
                onPress={() => void pick(outfit)}
                disabled={pickedToday}
              />
            </Card>
          </Animated.View>
          );
        })}

        {today && today.outfits.length > 0 && (
          <Pressable
            onPress={rejectAndShuffle}
            // T-137: a real control, not loose text — role + explicit label.
            accessibilityRole="button"
            accessibilityLabel="None of these? Shuffle for other options."
            style={s.notToday}>
            <Caption>
              {depthMode ? "None of these? Shuffle for another." : "None of these? Shuffle the 3 options."}
            </Caption>
          </Pressable>
        )}
      </Scroll>
      {toast && (
        <Toast
          message={toast.message}
          onUndo={
            toast.undo
              ? () => {
                  toast.undo?.();
                  setToast(null);
                }
              : undefined
          }
        />
      )}
      <Confirm
        visible={reconnect}
        title="This device needs to reconnect"
        body="Your wardrobe and preferences stay right here on this phone. The old cloud link is signed out and can't be recovered without its security key — reconnecting starts a fresh one."
        confirmLabel="Reconnect"
        cancelLabel="Not now"
        onConfirm={() => void confirmReconnect()}
        onCancel={() => {
          reconnectDismissed.current = true;
          setReconnect(false);
        }}
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: space.m },
  rowBetween: { flexDirection: "row", justifyContent: "space-between" },
  thumbs: { flexDirection: "row", gap: space.s },
  thumb: { flex: 1, aspectRatio: 0.8, borderRadius: radius.sm, borderWidth: StyleSheet.hairlineWidth },
  notToday: { alignItems: "center", paddingVertical: space.m },
});
