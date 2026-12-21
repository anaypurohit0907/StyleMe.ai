/**
 * T-166: visual previews for the expanded pattern + fit options — a small
 * swatch/icon beside each label instead of bare text chips. Pure RN views
 * (no image assets), themed via the shared token set.
 */
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Fit, Pattern } from "@styleme/schema";
import { radius, space } from "@styleme/design";
import { useTheme } from "@/lib/theme";

function Dots({ rows, cols, color, size = 4 }: { rows: number; cols: number; color: string; size?: number }) {
  const cells = Array.from({ length: rows * cols }, (_, i) => i);
  return (
    <View style={s.grid}>
      {cells.map((i) => (
        <View
          key={i}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            margin: 1.5,
          }}
        />
      ))}
    </View>
  );
}

export function PatternPreview({ pattern, tint }: { pattern: Pattern; tint: string }) {
  const t = useTheme();
  const bg = t.surfaceAlt;
  const accent = tint || t.accent;
  const ink = t.ink;

  let body: ReactNode;
  switch (pattern) {
    case "solid":
      body = (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: accent,
            opacity: 0.85,
          }}
        />
      );
      break;
    case "striped":
      body = (
        <View style={s.center}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={{ width: 18, height: 2, backgroundColor: accent, marginVertical: 1.5 }} />
          ))}
        </View>
      );
      break;
    case "check":
      body = (
        <View style={s.center}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ flexDirection: "row" }}>
              {[0, 1, 2].map((j) => (
                <View
                  key={j}
                  style={{
                    width: 5,
                    height: 5,
                    backgroundColor: (i + j) % 2 === 0 ? accent : "transparent",
                    borderWidth: 0.5,
                    borderColor: accent,
                  }}
                />
              ))}
            </View>
          ))}
        </View>
      );
      break;
    case "plaid":
      body = (
        <View style={s.center}>
          {[0, 1].map((i) => (
            <View key={i} style={{ position: "absolute", width: 18, height: 3, backgroundColor: accent, top: 6 + i * 7 }} />
          ))}
          {[0, 1].map((i) => (
            <View key={i} style={{ position: "absolute", height: 18, width: 3, backgroundColor: ink, left: 6 + i * 7, opacity: 0.6 }} />
          ))}
        </View>
      );
      break;
    case "floral":
      body = <Dots rows={3} cols={3} color={accent} size={5} />;
      break;
    case "graphic":
      body = (
        <View style={s.center}>
          <View style={{ width: 14, height: 3, backgroundColor: ink, borderRadius: 2 }} />
          <View style={{ width: 9, height: 3, backgroundColor: accent, borderRadius: 2, marginTop: 3 }} />
          <View style={{ width: 12, height: 3, backgroundColor: ink, borderRadius: 2, marginTop: 3 }} />
        </View>
      );
      break;
    case "animal":
      body = <Dots rows={3} cols={3} color={ink} size={4} />;
      break;
    case "houndstooth":
      body = (
        <View style={s.center}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={{ flexDirection: "row" }}>
              {[0, 1, 2, 3].map((j) => (
                <View
                  key={j}
                  style={{
                    width: 4,
                    height: 4,
                    backgroundColor: (i + j) % 2 === 0 ? ink : accent,
                    opacity: (i + j) % 2 === 0 ? 0.85 : 0.7,
                  }}
                />
              ))}
            </View>
          ))}
        </View>
      );
      break;
    case "paisley":
      body = (
        <View style={s.center}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={{
                width: 7,
                height: 10,
                borderRadius: 5,
                borderWidth: 2,
                borderColor: accent,
                transform: [{ rotate: `${-25 + i * 25}deg` }],
                marginHorizontal: 1,
              }}
            />
          ))}
        </View>
      );
      break;
    case "geometric":
      body = (
        <View style={s.center}>
          <View style={{ width: 8, height: 8, backgroundColor: accent, transform: [{ rotate: "45deg" }] }} />
          <View style={{ width: 6, height: 6, backgroundColor: ink, marginLeft: 5, transform: [{ rotate: "45deg" }], opacity: 0.7 }} />
        </View>
      );
      break;
    case "camo":
      body = (
        <View style={s.center}>
          <View style={{ width: 12, height: 8, borderRadius: 5, backgroundColor: accent, marginRight: 4 }} />
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: ink, opacity: 0.55, marginLeft: 6 }} />
        </View>
      );
      break;
    case "tie-dye":
      body = (
        <View style={s.center}>
          <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 3, borderColor: accent }} />
          <View style={{ position: "absolute", width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: ink, opacity: 0.6 }} />
        </View>
      );
      break;
    case "ombre":
      body = (
        <View style={s.center}>
          {[0.25, 0.45, 0.65, 0.85, 1].map((o, i) => (
            <View key={i} style={{ width: 18, height: 3, backgroundColor: accent, opacity: o, marginVertical: 0.5 }} />
          ))}
        </View>
      );
      break;
    case "color-block":
      body = (
        <View style={s.center}>
          <View style={{ flexDirection: "row" }}>
            <View style={{ width: 9, height: 9, backgroundColor: accent }} />
            <View style={{ width: 9, height: 9, backgroundColor: ink, opacity: 0.65 }} />
          </View>
          <View style={{ flexDirection: "row" }}>
            <View style={{ width: 9, height: 9, backgroundColor: "#E8A33D" }} />
            <View style={{ width: 9, height: 9, backgroundColor: "#3F7FBF" }} />
          </View>
        </View>
      );
      break;
    case "polka-dot":
      body = <Dots rows={3} cols={3} color={accent} size={3} />;
      break;
    case "abstract":
      body = (
        <View style={s.center}>
          <View style={{ width: 14, height: 4, borderRadius: 2, backgroundColor: accent, transform: [{ rotate: "20deg" }] }} />
          <View style={{ width: 4, height: 14, borderRadius: 2, backgroundColor: ink, opacity: 0.6, transform: [{ rotate: "35deg" }], marginLeft: 8 }} />
        </View>
      );
      break;
    default:
      body = <Dots rows={2} cols={2} color={ink} size={4} />;
  }

  return (
    <View style={[s.preview, { backgroundColor: bg, borderColor: t.line }]}>{body}</View>
  );
}

const FIT_WIDTH: Record<Fit, number> = {
  "skin-tight": 8,
  slim: 10,
  tailored: 11,
  regular: 13,
  relaxed: 16,
  loose: 18,
  oversized: 20,
  boxy: 20,
  "wide-leg": 12,
  baggy: 21,
};

export function FitPreview({ fit }: { fit: Fit }) {
  const t = useTheme();
  const w = FIT_WIDTH[fit];
  const short = fit === "boxy" || fit === "oversized" || fit === "baggy";
  return (
    <View style={[s.preview, { backgroundColor: t.surfaceAlt, borderColor: t.line }]}>
      <View style={s.center}>
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.ink, opacity: 0.75 }} />
        <View
          style={{
            width: w,
            height: short ? 9 : 11,
            borderRadius: 3,
            backgroundColor: t.ink,
            opacity: 0.7,
            marginTop: 1,
          }}
        />
        <View style={{ flexDirection: "row", gap: fit === "wide-leg" ? 4 : 2, marginTop: 1 }}>
          <View style={{ width: fit === "wide-leg" ? 6 : 4, height: 5, backgroundColor: t.ink, opacity: 0.6, borderRadius: 1 }} />
          <View style={{ width: fit === "wide-leg" ? 6 : 4, height: 5, backgroundColor: t.ink, opacity: 0.6, borderRadius: 1 }} />
        </View>
      </View>
    </View>
  );
}

export function PreviewChip({
  label,
  selected,
  onPress,
  children,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected }}
      style={[
        s.chip,
        { backgroundColor: t.surface, borderColor: t.line },
        selected && { backgroundColor: t.ink, borderColor: t.ink },
      ]}>
      {children}
      <Text style={[s.chipLabel, { color: t.ink }, selected && { color: t.bg }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  preview: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  grid: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", padding: 2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
    paddingHorizontal: space.s,
    paddingVertical: 6,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipLabel: { fontSize: 13 },
});
