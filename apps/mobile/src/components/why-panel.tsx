/**
 * The "why" surface — StyleMe's transparency layer.
 *
 * WhyPanel: expandable per-outfit reason list (top 3, human sentences).
 * Long-press a reason to never-mix that outfit's two loudest colors —
 * the rule is appended to prefs.neverMix and the engine hard-filters it.
 * OutfitBadge: qualitative read of the score instead of a raw float.
 * Toast: lightweight undo affordance for the never-mix action.
 */
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { ColorName, Garment, ScoredOutfit } from "@styleme/schema";
import { isNeutral, SLOT_MASS } from "@styleme/engine";
import { colors, radius, space, type as typo } from "@styleme/design";
import { useToneProfile, voice } from "@/lib/tone";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/lib/theme";

/**
 * The two colors most worth binding to a never-mix rule in this outfit:
 * the highest-mass chromatic pair, falling back to the two loudest colors
 * overall when the outfit is all-neutral.
 */
export function neverMixPairFor(
  outfit: ScoredOutfit,
  byId: Map<string, Garment>,
): [ColorName, ColorName] | null {
  const mass: Partial<Record<ColorName, number>> = {};
  for (const id of outfit.garmentIds) {
    const g = byId.get(id);
    if (!g) continue;
    const m = SLOT_MASS[g.attrs.slot] ?? 0.5;
    for (const c of g.attrs.colors) mass[c] = Math.max(mass[c] ?? 0, m);
  }
  const all = Object.keys(mass) as ColorName[];
  const chromatic = all.filter((c) => !isNeutral(c));
  const pool = chromatic.length >= 2 ? chromatic : all;
  const ranked = [...pool].sort((a, b) => (mass[b] ?? 0) - (mass[a] ?? 0));
  if (ranked.length < 2) return null;
  const first = ranked[0]!;
  const second = ranked[1]!;
  return [first, second];
}

/** Qualitative badge: "very you" / "safe bet" / "wildcard". */
export function OutfitBadge({ score, best }: { score: number; best: number }) {
  const t = useTheme();
  const gap = best - score;
  const label = gap < 0.01 ? "Very you" : gap <= 0.75 ? "Safe bet" : "Wildcard";
  return (
    <View style={[b.badge, { backgroundColor: t.surfaceAlt }, label === "Very you" && { backgroundColor: t.accentSoft }]}>
      <Text style={[b.text, { color: t.inkSoft }, label === "Very you" && { color: t.accent }]}>{label}</Text>
    </View>
  );
}

export function WhyPanel({
  outfit,
  byId,
  onNeverMix,
  fallback = false,
}: {
  outfit: ScoredOutfit;
  byId: Map<string, Garment>;
  onNeverMix: (pair: [ColorName, ColorName]) => void;
  /** T-121: true when the engine returned its least-bad fallback — the
   * empty-reasons state must not affirm a compromise outfit. */
  fallback?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const tone = useToneProfile();
  const t = useTheme();
  const reasons = outfit.reasons
    .filter((r) => r.score > 0.05)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  return (
    <View style={{ gap: space.s }}>
      <Pressable
        onPress={() => setOpen((x) => !x)}
        accessibilityRole="button"
        accessibilityLabel={open ? "Hide the reasons" : voice("why_these", tone)}
        style={({ pressed }) => [p.toggle, pressed && { opacity: 0.6 }]}>
        <Text style={[p.toggleText, { color: t.accent }]}>{open ? "Hide the why" : voice("why_these", tone)}</Text>
      </Pressable>
      {open &&
        (reasons.length > 0 ? (
          <View style={{ gap: space.xs }}>
            {reasons.map((r) => (
              <Pressable
                key={r.rule}
                onLongPress={() => {
                  const pair = neverMixPairFor(outfit, byId);
                  if (pair) onNeverMix(pair);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Reason: ${r.text}. Ban this outfit's loudest color pair from the actions menu.`}
                // T-137: long-press is invisible to TalkBack — expose it as
                // a named custom action instead.
                accessibilityActions={[{ name: "longpress", label: "Ban this outfit's loudest color pair" }]}
                onAccessibilityAction={(e) => {
                  if (e.nativeEvent.actionName === "longpress") {
                    const pair = neverMixPairFor(outfit, byId);
                    if (pair) onNeverMix(pair);
                  }
                }}
                style={({ pressed }) => [p.reason, pressed && { opacity: 0.6 }]}>
                <Text style={[p.reasonText, { color: t.ink }]}>{r.text}</Text>
              </Pressable>
            ))}
            <Text style={[p.hint, { color: t.inkFaint }]}>Press and hold a reason to ban this outfit&apos;s loudest color pair.</Text>
          </View>
        ) : (
          <Text style={[p.reasonText, { color: t.ink }]}>
            {fallback ? voice("narrate_fallback_why", tone, "fallback-why") : "Complete, coherent, yours."}
          </Text>
        ))}
    </View>
  );
}

export function Toast({ message, onUndo }: { message: string; onUndo?: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // T-287: on dark themes (Nightowl/Rust) a dark toast blends into the dark bg
  // (1.1:1 container contrast) — invert to warm cream with dark ink + a hairline
  // border so the message and Undo stay visible; light themes keep the dark toast.
  const inverted = theme.isDark;
  return (
    // T-275: dark mode's glass tab bar is an absolute overlay (64 + inset);
    // lift the toast above it so Undo stays visible and tappable.
    <View
      style={[
        t.wrap,
        {
          bottom: space.l + (theme.isDark ? 64 + insets.bottom : 0),
          backgroundColor: inverted ? theme.ink : colors.ink,
          borderColor: inverted ? theme.line : "transparent",
          borderWidth: inverted ? StyleSheet.hairlineWidth : 0,
        },
      ]}>
      <Text style={[t.message, { color: inverted ? theme.bg : "#FFFFFF" }]}>{message}</Text>
      {onUndo && (
        <Pressable onPress={onUndo} hitSlop={12} accessibilityRole="button" accessibilityLabel="Undo">
          <Text style={[t.undo, { color: inverted ? theme.bg : colors.accentSoft }]}>Undo</Text>
        </Pressable>
      )}
    </View>
  );
}

const b = StyleSheet.create({
  badge: {
    borderRadius: radius.pill,
    paddingHorizontal: space.s,
    paddingVertical: 2,
  },
  text: { ...typo.caption },
});

const p = StyleSheet.create({
  toggle: { alignSelf: "flex-start" },
  toggleText: { ...typo.caption, fontWeight: "600" },
  reason: { alignSelf: "flex-start" },
  reasonText: { ...typo.body },
  hint: { ...typo.caption },
});

const t = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: space.m,
    right: space.m,
    bottom: space.l,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.m,
    backgroundColor: colors.ink,
    borderRadius: radius.md,
    padding: space.m,
  },
  message: { flex: 1, ...typo.body, color: "#FFFFFF" },
  undo: { ...typo.body, fontWeight: "600", color: colors.accentSoft },
});
