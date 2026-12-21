/**
 * T-166: searchable subtype picker — type-to-filter suggestions over the
 * shared garment taxonomy, slot-ranked, with free-text fallback (the
 * persisted subtype stays a free string, so anything is accepted).
 */
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { Slot } from "@styleme/schema";
import { radius, space } from "@styleme/design";
import { Caption, Chip } from "@/components/ui";
import { useTheme } from "@/lib/theme";
import { isKnownSubtype, searchSubtypes, subtypeHint } from "@/lib/subtype-taxonomy";

export function SubtypePicker({
  value,
  onChange,
  slot,
}: {
  value?: string;
  onChange: (v: string | undefined) => void;
  slot?: Slot;
}) {
  const t = useTheme();
  const [query, setQuery] = useState(value ?? "");
  const [open, setOpen] = useState(false);

  const trimmed = query.trim();
  const matches = searchSubtypes(trimmed, slot);
  const showCustom = trimmed.length > 0 && !isKnownSubtype(trimmed);

  function type(v: string) {
    const next = v.slice(0, 32);
    setQuery(next);
    setOpen(true);
    onChange(next.trim() || undefined);
  }

  function choose(label: string) {
    const next = label.slice(0, 32);
    setQuery(next);
    onChange(next);
    setOpen(false);
  }

  function clear() {
    setQuery("");
    onChange(undefined);
    setOpen(false);
  }

  return (
    <View style={{ gap: space.s }}>
      <View style={s.row}>
        <TextInput
          value={query}
          onChangeText={type}
          onFocus={() => setOpen(true)}
          placeholder="Search garment type…"
          placeholderTextColor={t.inkFaint}
          accessibilityLabel="Search garment type"
          autoCorrect={false}
          autoCapitalize="none"
          style={[
            s.input,
            { backgroundColor: t.surface, borderColor: t.line, color: t.ink },
          ]}
        />
        {value ? <Chip label="clear" onPress={clear} /> : null}
        {open ? <Chip label="done" onPress={() => setOpen(false)} /> : null}
      </View>
      {open ? (
        <View style={[s.dropdown, { backgroundColor: t.surface, borderColor: t.line }]}>
          <ScrollView
            style={s.list}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            accessibilityLabel="Garment type suggestions">
            {matches.map((o) => {
              const selected = value?.toLowerCase() === o.label;
              return (
                <Pressable
                  key={o.label}
                  onPress={() => choose(o.label)}
                  accessibilityRole="button"
                  accessibilityLabel={subtypeHint(o)}
                  accessibilityState={{ selected }}
                  style={[
                    s.option,
                    { borderColor: t.line },
                    selected && { backgroundColor: t.surfaceAlt },
                  ]}>
                  <Text style={[s.optionLabel, { color: t.ink }]}>{o.label}</Text>
                  <Text style={[s.optionHint, { color: t.inkFaint }]}>{o.group}</Text>
                </Pressable>
              );
            })}
            {showCustom ? (
              <Pressable
                onPress={() => choose(trimmed)}
                accessibilityRole="button"
                accessibilityLabel={`Use custom garment type ${trimmed}`}
                style={[s.option, { borderColor: t.line }]}>
                <Text style={[s.optionLabel, { color: t.ink }]}>{`Use "${trimmed}"`}</Text>
                <Text style={[s.optionHint, { color: t.inkFaint }]}>custom</Text>
              </Pressable>
            ) : null}
            {matches.length === 0 && !showCustom ? (
              <View style={s.empty}>
                <Caption>No matches — keep typing to use your own name.</Caption>
              </View>
            ) : null}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.s },
  input: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
  },
  dropdown: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    overflow: "hidden",
  },
  list: { maxHeight: 220 },
  option: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  optionLabel: { fontSize: 15 },
  optionHint: { fontSize: 12 },
  empty: { padding: space.m },
});
