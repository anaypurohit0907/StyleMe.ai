/**
 * T-166: full-spectrum color picker — three accessible HSV tracks (hue,
 * saturation, brightness), live preview, and the nearest palette anchor the
 * engine rules still match on. Pure RN (no extra native deps): responder
 * tracks + segment gradients, adjustable for TalkBack/VoiceOver.
 */
import { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from "react-native";
import { paletteSwatch, radius, space } from "@styleme/design";
import { Btn, Caption } from "@/components/ui";
import { useTheme } from "@/lib/theme";
import {
  clamp01,
  hsvToHex,
  nearestPaletteAnchor,
  normalizeHue,
  type Hsv,
} from "@/lib/color-spectrum";

interface TrackProps {
  label: string;
  value: number;
  max: number;
  display: string;
  segments: string[];
  onChange: (v: number) => void;
}

function SliderTrack({ label, value, max, display, segments, onChange }: TrackProps) {
  const [width, setWidth] = useState(0);
  const t = useTheme();
  const apply = (e: GestureResponderEvent) => {
    if (width <= 0) return;
    const x = Math.max(0, Math.min(width, e.nativeEvent.locationX));
    onChange((x / width) * max);
  };
  const step = max / 20;
  const thumbLeft = width > 0 ? Math.max(0, Math.min(width - 16, (value / max) * width - 8)) : 0;
  return (
    <View style={{ gap: space.xs }}>
      <View style={s.trackHead}>
        <Caption>{label}</Caption>
        <Caption>{display}</Caption>
      </View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: Math.round(max), now: Math.round(value), text: display }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => {
          const dir = e.nativeEvent.actionName === "increment" ? 1 : -1;
          onChange(Math.max(0, Math.min(max, value + dir * step)));
        }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={apply}
        onResponderMove={apply}
        style={[s.track, { borderColor: t.line }]}>
        <View pointerEvents="none" style={s.segments}>
          {segments.map((c, i) => (
            <View key={i} style={{ flex: 1, backgroundColor: c }} />
          ))}
        </View>
        <View
          pointerEvents="none"
          style={[s.thumb, { left: thumbLeft, backgroundColor: t.bg, borderColor: t.ink }]}
        />
      </View>
    </View>
  );
}

const HUES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

export function ColorSpectrumPicker({
  initial,
  onPick,
  onClose,
}: {
  initial?: Hsv;
  onPick: (hsv: Hsv, anchorName: string) => void;
  onClose?: () => void;
}) {
  const t = useTheme();
  const [h, setH] = useState(initial ? normalizeHue(initial.h) : 120);
  const [sat, setSat] = useState(initial ? clamp01(initial.s) : 0.35);
  const [val, setVal] = useState(initial ? clamp01(initial.v) : 0.75);

  const hex = hsvToHex(h, sat, val);
  const anchor = nearestPaletteAnchor(h, sat, val, paletteSwatch);

  const hueSegments = HUES.map((deg) => hsvToHex(deg, 1, 1));
  const satSegments = HUES.map((_, i) => hsvToHex(h, i / (HUES.length - 1), val));
  const valSegments = HUES.map((_, i) => hsvToHex(h, sat, i / (HUES.length - 1)));

  return (
    <View style={[s.panel, { borderColor: t.line, backgroundColor: t.surface }]}>
      <View style={s.previewRow}>
        <View style={[s.preview, { backgroundColor: hex, borderColor: t.line }]} />
        <View style={{ flex: 1, gap: space.xs }}>
          <Text style={[s.hex, { color: t.ink }]}>{hex}</Text>
          <Caption>Closest palette match: {anchor.name}</Caption>
        </View>
      </View>
      <SliderTrack
        label="Hue"
        value={h}
        max={360}
        display={`${Math.round(h)}°`}
        segments={hueSegments}
        onChange={(v) => setH(normalizeHue(v))}
      />
      <SliderTrack
        label="Saturation"
        value={sat * 100}
        max={100}
        display={`${Math.round(sat * 100)}%`}
        segments={satSegments}
        onChange={(v) => setSat(clamp01(v / 100))}
      />
      <SliderTrack
        label="Brightness"
        value={val * 100}
        max={100}
        display={`${Math.round(val * 100)}%`}
        segments={valSegments}
        onChange={(v) => setVal(clamp01(v / 100))}
      />
      <View style={s.actions}>
        <Btn
          label="Use this color"
          onPress={() => onPick({ h, s: sat, v: val }, anchor.name)}
        />
        {onClose ? <Btn label="Close" variant="ghost" onPress={onClose} /> : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  panel: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.m,
    gap: space.m,
  },
  previewRow: { flexDirection: "row", alignItems: "center", gap: space.m },
  preview: {
    width: 56,
    height: 56,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
  },
  hex: { fontSize: 16, fontWeight: "600" },
  trackHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  track: {
    height: 32,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    justifyContent: "center",
  },
  segments: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, flexDirection: "row" },
  thumb: {
    position: "absolute",
    width: 16,
    height: 28,
    borderRadius: 6,
    borderWidth: 2,
  },
  actions: { gap: space.s },
});
