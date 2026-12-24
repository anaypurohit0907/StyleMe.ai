import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Image, StyleSheet, TextInput, View } from "react-native";
import Animated, { FadeIn, useReducedMotion } from "react-native-reanimated";
import { useFocusEffect, useRouter } from "expo-router";
import { LAUNDRY_MAX_IDS, type Garment, type GarmentStatus } from "@styleme/schema";
import { isNeutral } from "@styleme/engine";
import { paletteSwatch, radius, space } from "@styleme/design";
import { Btn, Caption, Chip, Empty, Progress, Screen, TextLink, Title, usePressFeedback, AnimatedPressable } from "@/components/ui";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { listGarments, setGarmentStatus } from "@/lib/db";
import { enqueueLaundry, onSyncEvent, queueLength } from "@/lib/sync-queue";
import { useTheme } from "@/lib/theme";
import { useToneProfile, voice } from "@/lib/tone";
import { depthRead, unlockPhrase } from "@/lib/wardrobe-depth";
import { sessionTargetOrNull } from "@/lib/local";

const SLOTS = ["all", "top", "bottom", "dress", "outerwear", "shoes", "accessory"] as const;
const STATUSES: ("all" | GarmentStatus)[] = ["all", "available", "in_wash", "in_use", "retired"];
const COLORS = ["all", "neutral", "color"] as const;
const STATUS_LABEL: Record<"all" | GarmentStatus, string> = {
  all: "all",
  available: "ready",
  in_wash: "in wash",
  in_use: "wearing",
  retired: "retired",
};

/** React purity lint: keep the impure clock call out of the component body. */
const nowMs = () => Date.now();

/** One wardrobe tile: press feedback + staggered entrance, reduce-motion aware. */
function Tile({ g, index }: { g: Garment; index: number }) {
  const router = useRouter();
  const t = useTheme();
  const reduce = useReducedMotion();
  const fb = usePressFeedback();
  return (
    <Animated.View
      style={s.tileWrap}
      // T-290: opacity-only entrance — FadeInDown translated tiles upward over
      // the filter header while animating (tiles appeared to overlap the
      // filters on first paint).
      entering={reduce ? undefined : FadeIn.duration(180).delay(Math.min(index, 8) * 30)}>
      <AnimatedPressable
        onPress={() => router.push(`/item/${g.id}`)}
        onPressIn={fb.onPressIn}
        onPressOut={fb.onPressOut}
        // T-137: TalkBack reads one coherent control — slot, colors, and
        // status, not loose child text.
        accessibilityRole="button"
        accessibilityLabel={`${g.attrs.nickname ? `${g.attrs.nickname}, ` : ""}${g.attrs.slot}, ${g.attrs.colors.join(" / ")}${
          g.status !== "available" ? `, ${STATUS_LABEL[g.status]}` : ""
        }`}
        style={[s.tile, { backgroundColor: t.surface, borderColor: t.line }, fb.style]}>
        {g.photoRef ? (
          <Image source={{ uri: g.photoRef }} style={[s.img, { borderColor: t.line }]} />
        ) : (
          <View style={[s.img, { borderColor: t.line, backgroundColor: paletteSwatch[g.attrs.colors[0]] ?? t.surfaceAlt }]} />
        )}
        <View style={s.tileBody}>
          {g.attrs.nickname ? <Caption>{g.attrs.nickname}</Caption> : null}
          <Caption>
            {g.attrs.slot} · {g.attrs.colors.join(" / ")}
          </Caption>
          {g.status !== "available" && (
            // T-118: shared label map — "in_use" reads as "wearing" like the
            // filter chip and item sheet, never a raw enum.
            <Caption>{STATUS_LABEL[g.status]}</Caption>
          )}
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
}

export default function Wardrobe() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tone = useToneProfile();
  const t = useTheme();
  const [garments, setGarments] = useState<Garment[]>([]);
  // T-067: the user's own guess or null — never an invented target.
  const [target, setTarget] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [washingAll, setWashingAll] = useState(false);
  const [washError, setWashError] = useState<string | null>(null);
  const [slot, setSlot] = useState<(typeof SLOTS)[number]>("all");
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("all");
  const [color, setColor] = useState<(typeof COLORS)[number]>("all");
  const [query, setQuery] = useState("");
  // T-076: one quiet sync line while the queue drains — reassurance, not a task.
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const clearTimer = () => {
      if (syncTimer.current) clearTimeout(syncTimer.current);
      syncTimer.current = null;
    };
    const off = onSyncEvent((e) => {
      if (e === "draining") {
        clearTimer();
        setSyncNote(voice("narrate_sync_saving", tone));
      } else if (e === "saved") {
        clearTimer();
        setSyncNote(voice("narrate_sync_saved", tone));
        syncTimer.current = setTimeout(() => setSyncNote(null), 2000);
      } else {
        void queueLength().then((n) =>
          setSyncNote(n > 0 ? voice("narrate_sync_held", tone) : null),
        );
      }
    });
    void queueLength().then((n) =>
      setSyncNote(n > 0 ? voice("narrate_sync_held", tone) : null),
    );
    return () => {
      off();
      clearTimer();
    };
  }, [tone]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [list, sizeTarget] = await Promise.all([listGarments(), sessionTargetOrNull()]);
      setGarments(list);
      setTarget(sizeTarget);
    } catch {
      // T-074 (Rei#5): a local DB failure must not look like an empty closet.
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const q = query.trim().toLowerCase();
  const shown = garments.filter((g) => {
    if (slot !== "all" && g.attrs.slot !== slot) return false;
    if (status !== "all" && g.status !== status) return false;
    if (color === "neutral" && !g.attrs.colors.some((c) => isNeutral(c))) return false;
    if (color === "color" && g.attrs.colors.every((c) => isNeutral(c))) return false;
    if (q) {
      const hay = [
        g.attrs.nickname ?? "",
        g.attrs.slot,
        g.attrs.subtype ?? "",
        ...g.attrs.colors,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const washedCount = garments.filter((g) => g.status === "in_wash").length;
  const filtersActive = slot !== "all" || status !== "all" || color !== "all" || q.length > 0;
  const depth = depthRead(garments, target);

  async function allWashed() {
    const ids = garments.filter((g) => g.status === "in_wash").map((g) => g.id);
    if (ids.length === 0) return;
    setWashingAll(true);
    setWashError(null);
    try {
      await setGarmentStatus(ids, "available");
    } catch {
      // T-133: local status is the user-facing truth — a failed write must
      // not look like a dead button.
      setWashError("Couldn't bring everything back — try again.");
      setWashingAll(false);
      return;
    }
    // The worker caps LaundryEvent.garmentIds (T-037) — chunk so a big
    // wardrobe can't enqueue an event the worker always 400s on.
    // T-218: the cap is the schema's exported constant, not a local copy.
    try {
      for (let i = 0; i < ids.length; i += LAUNDRY_MAX_IDS) {
        await enqueueLaundry({
          garmentIds: ids.slice(i, i + LAUNDRY_MAX_IDS),
          event: "washed",
          expectedAvailableAt: null,
          ts: nowMs(),
        });
      }
    } catch {
      // Queue failure never blocks the local state change; next drain retries.
    }
    await reload();
    setWashingAll(false);
  }

  function clearFilters() {
    setSlot("all");
    setStatus("all");
    setColor("all");
    setQuery("");
  }

  const showGrid = !loading && !error && garments.length > 0 && shown.length > 0;
  // T-269: ScrollView mounted every tile (image + entering animation) at once;
  // FlatList windows the 2-column grid so 200-item wardrobes stay smooth.
  const header = (
    <View style={s.headerBlock}>
        <View style={s.head}>
          <View style={{ flex: 1 }}>
            <Title>Wardrobe</Title>
            <Caption>{garments.length} pieces · {washedCount} in wash</Caption>
          </View>
          <Btn label="Add" onPress={() => router.push("/(tabs)/capture")} />
        </View>
        {syncNote ? <Caption>{syncNote}</Caption> : null}
        {garments.length > 0 && depth.target !== null && (
          <View style={{ gap: space.s, marginBottom: space.m }}>
            <Progress value={depth.pieces / depth.target} label={voice("depth_goal", tone)} />
            <Caption>
              {(() => {
                const phrase = unlockPhrase(depth);
                return phrase
                  ? `${depth.pieces} of ~${depth.target} · ${phrase}`
                  : `${depth.pieces} of ~${depth.target} pieces.`;
              })()}
            </Caption>
          </View>
        )}
        {shown.length > 0 && (
          <>
            <TextLink label="What to add next" onPress={() => router.push("/gap")} />
            <TextLink label="Back up your closet — Settings" onPress={() => router.push("/(tabs)/dna")} />
          </>
        )}

        <View style={s.searchRow}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search your wardrobe"
            placeholderTextColor={t.inkFaint}
            accessibilityLabel="Search your wardrobe"
            autoCorrect={false}
            returnKeyType="search"
            style={[
              s.searchInput,
              { backgroundColor: t.surface, borderColor: t.line, color: t.ink },
            ]}
          />
          {query.length > 0 ? (
            <TextLink label="Clear" onPress={() => setQuery("")} />
          ) : null}
        </View>

        <View style={s.chips}>
          {SLOTS.map((s0) => (
            <Chip key={s0} label={s0} selected={slot === s0} onPress={() => setSlot(s0)} />
          ))}
        </View>
        <View style={s.chips}>
          {STATUSES.map((s0) => (
            <Chip
              key={s0}
              label={STATUS_LABEL[s0]}
              selected={status === s0}
              onPress={() => setStatus(s0)}
            />
          ))}
        </View>
        <View style={s.chips}>
          {COLORS.map((c) => (
            <Chip
              key={c}
              label={c === "all" ? "all colors" : c}
              selected={color === c}
              onPress={() => setColor(c)}
            />
          ))}
        </View>

        {washedCount > 0 && (
          <>
            <Btn
              label={`All washed (${washedCount})`}
              variant="ghost"
              onPress={() => void allWashed()}
              loading={washingAll}
            />
            {washError ? <Caption>{washError}</Caption> : null}
          </>
        )}

        {loading ? (
          <View style={s.grid}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={[s.tile, { backgroundColor: t.surface, borderColor: t.line }]}>
                <View style={[s.img, { backgroundColor: t.surfaceAlt }]} />
                <View style={s.tileBody}>
                  <Caption> </Caption>
                </View>
              </View>
            ))}
          </View>
        ) : error ? (
          <Empty
            title="Couldn't load your wardrobe."
            body="Your pieces are safe on this phone — the list just failed to load. Try again."
            action={<Btn label="Try again" onPress={() => void reload()} />}
          />
        ) : garments.length === 0 ? (
          <Empty
            title={voice("wardrobe_empty", tone)}
            body="Photograph a piece and it lands here, tagged and ready."
            action={
              <View style={{ gap: space.s, alignSelf: "stretch" }}>
                <Btn label="Add clothes" onPress={() => router.push("/(tabs)/capture")} />
                <TextLink label="What to add next" onPress={() => router.push("/gap")} />
                <TextLink label="Back up your closet — Settings" onPress={() => router.push("/(tabs)/dna")} />
              </View>
            }
          />
        ) : shown.length === 0 ? (
          <Empty
            title="Nothing matches those filters."
            body={filtersActive ? "Try a different search, slot, status, or color." : "Nothing here yet."}
            action={
              <View style={{ gap: space.s, alignSelf: "stretch" }}>
                <Btn label="Clear filters" variant="ghost" onPress={clearFilters} />
                <TextLink label="What to add next" onPress={() => router.push("/gap")} />
                <TextLink label="Back up your closet — Settings" onPress={() => router.push("/(tabs)/dna")} />
              </View>
            }
          />
        ) : null}
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={showGrid ? shown : []}
        keyExtractor={(g) => g.id}
        numColumns={2}
        columnWrapperStyle={s.row}
        renderItem={({ item, index }) => <Tile g={item} index={index} />}
        ListHeaderComponent={header}
        contentContainerStyle={[
          s.listContent,
          { paddingBottom: space.xxl + (t.isDark ? 64 + insets.bottom : 0) },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={12}
        windowSize={7}
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: space.m },
  searchRow: { flexDirection: "row", alignItems: "center", gap: space.s },
  searchInput: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    fontSize: 16,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.s },
  listContent: { padding: space.m },
  headerBlock: { gap: space.m, marginBottom: space.m },
  // Loading skeleton only (T-269: the live grid is FlatList-windowed).
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.m },
  row: { justifyContent: "space-between" },
  // The animated wrapper is the FlatList cell; it owns the column width so the
  // inner tile resolves against it (T-063) and the odd last tile stays half-width.
  tileWrap: { width: "48%", marginBottom: space.m },
  tile: {
    width: "100%",
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  img: { width: "100%", aspectRatio: 0.8, borderWidth: StyleSheet.hairlineWidth },
  tileBody: { padding: space.s, gap: 2 },
});
