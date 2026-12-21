import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import * as Haptics from "expo-haptics";
import type { Occasion } from "@styleme/schema";
import { radius, space } from "@styleme/design";
import { AnimatedPressable, Caption, Card, Title, usePressFeedback } from "@/components/ui";
import { useTheme } from "@/lib/theme";
import {
  OCCASION_GROUPS,
  occasionGroup,
  occasionName,
  resolveOccasionText,
  suggestOccasions,
  type OccasionClock,
  type OccasionHistory,
  type OccasionSuggestion,
  type WardrobeFit,
} from "@/lib/occasion";

interface Props {
  value: Occasion;
  onChange: (next: Occasion) => void;
  clock: OccasionClock;
  history: OccasionHistory;
  /** T-180: wardrobe fit for dressable-first "Right now" tiles. */
  wardrobe?: WardrobeFit;
}

/**
 * T-167 — smart occasion selector. Not a dropdown, not a chip row: a plan
 * composer with free-text typeahead, context-ranked "Right now" tiles, and
 * grouped visual collections.
 */
export function OccasionPicker({ value, onChange, clock, history, wardrobe }: Props) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [miss, setMiss] = useState<string | null>(null);

  const nowSuggestions = suggestOccasions(clock, { history, wardrobe, limit: 4 });
  const matches = query.trim() ? suggestOccasions(clock, { query, history, wardrobe, limit: 6 }) : [];

  function choose(next: Occasion) {
    void Haptics.selectionAsync();
    onChange(next);
    setOpen(false);
    setQuery("");
    setMiss(null);
  }

  function submitFreeText() {
    const raw = query.trim();
    if (!raw) return;
    const resolved = resolveOccasionText(raw, clock, history);
    if (resolved) {
      choose(resolved);
    } else {
      setMiss(`No plan matches “${raw}”. Pick a tile below.`);
    }
  }

  function openPicker() {
    setMiss(null);
    setOpen(true);
  }

  if (!open) {
    return (
      <AnimatedPressable
        onPress={openPicker}
        accessibilityRole="button"
        accessibilityLabel={`Occasion: ${occasionName(value)}. Change occasion.`}
        style={[s.trigger, { backgroundColor: t.surface, borderColor: t.line }]}>
        <View style={{ flex: 1 }}>
          <Caption>Occasion · {occasionGroup(value).title}</Caption>
          <Title>{occasionName(value)}</Title>
        </View>
        <Caption>Change</Caption>
      </AnimatedPressable>
    );
  }

  return (
    <Card style={{ gap: space.m }}>
      <View style={s.rowBetween}>
        <Caption>What&apos;s the plan?</Caption>
        <AnimatedPressable
          onPress={() => setOpen(false)}
          accessibilityRole="button"
          accessibilityLabel="Close occasion picker"
          style={s.close}>
          <Caption>Done</Caption>
        </AnimatedPressable>
      </View>

      <TextInput
        value={query}
        onChangeText={(v) => {
          setQuery(v);
          setMiss(null);
        }}
        onSubmitEditing={submitFreeText}
        placeholder="Type it — “dinner date”, “wfh”, “wedding”…"
        placeholderTextColor={t.inkFaint}
        returnKeyType="done"
        autoCorrect={false}
        accessibilityLabel="Describe the occasion"
        style={[s.input, { backgroundColor: t.surfaceAlt, borderColor: t.line, color: t.ink }]}
      />

      {query.trim() ? (
        <View style={{ gap: space.s }}>
          {matches.length > 0 ? (
            matches.map((m) => (
              <SuggestionRow key={m.occasion} item={m} onPress={() => choose(m.occasion)} />
            ))
          ) : (
            <Caption>
              {miss ?? `No plan matches “${query.trim()}”. Try “work”, “brunch” or “wedding”.`}
            </Caption>
          )}
        </View>
      ) : (
        <>
          <View style={{ gap: space.s }}>
            <Caption>Right now</Caption>
            <View style={s.grid}>
              {nowSuggestions.map((m) => (
                <SuggestionTile
                  key={m.occasion}
                  item={m}
                  selected={value === m.occasion}
                  onPress={() => choose(m.occasion)}
                />
              ))}
            </View>
          </View>

          {history.recent.length > 0 && (
            <View style={{ gap: space.s }}>
              <Caption>Recent</Caption>
              <View style={s.grid}>
                {history.recent.slice(0, 4).map((o) => (
                  <Tile
                    key={o}
                    label={occasionName(o)}
                    selected={value === o}
                    onPress={() => choose(o)}
                  />
                ))}
              </View>
            </View>
          )}

          {OCCASION_GROUPS.map((group) => (
            <View key={group.id} style={{ gap: space.s }}>
              <Caption>{group.title}</Caption>
              <View style={s.grid}>
                {group.items.map((o) => (
                  <Tile
                    key={o}
                    label={occasionName(o)}
                    selected={value === o}
                    onPress={() => choose(o)}
                  />
                ))}
              </View>
            </View>
          ))}
        </>
      )}
    </Card>
  );
}

function SuggestionRow({
  item,
  onPress,
}: {
  item: OccasionSuggestion;
  onPress: () => void;
}) {
  const t = useTheme();
  const fb = usePressFeedback();
  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={fb.onPressIn}
      onPressOut={fb.onPressOut}
      accessibilityRole="button"
      accessibilityLabel={`${item.label}, ${item.group}. ${item.reason}`}
      style={[
        s.row,
        { backgroundColor: t.surfaceAlt, borderColor: t.line },
        fb.style,
      ]}>
      <View style={{ flex: 1 }}>
        <Text style={[s.tileText, { color: t.ink }]}>{item.label}</Text>
        <Caption>{item.group}</Caption>
      </View>
      <Caption>{item.reason}</Caption>
    </AnimatedPressable>
  );
}

function SuggestionTile({
  item,
  selected,
  onPress,
}: {
  item: OccasionSuggestion;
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
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${item.label}, ${item.group}. ${item.reason}`}
      style={[
        s.tile,
        { backgroundColor: selected ? t.accentSoft : t.surfaceAlt, borderColor: selected ? t.accent : t.line },
        fb.style,
      ]}>
      <Text style={[s.tileText, { color: t.ink }]}>{item.label}</Text>
      <Caption>{item.reason}</Caption>
    </AnimatedPressable>
  );
}

function Tile({
  label,
  selected,
  onPress,
}: {
  label: string;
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
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={[
        s.tile,
        { backgroundColor: selected ? t.accentSoft : t.surfaceAlt, borderColor: selected ? t.accent : t.line },
        fb.style,
      ]}>
      <Text style={[s.tileText, { color: t.ink }]}>{label}</Text>
    </AnimatedPressable>
  );
}

const s = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.m,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: space.m,
    paddingVertical: space.m,
  },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  close: { paddingVertical: space.xs, paddingHorizontal: space.s },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    fontSize: 16,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.s },
  tile: {
    flexGrow: 1,
    flexBasis: "47%",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    gap: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.s,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
  },
  tileText: { fontSize: 15, fontWeight: "600" },
});
