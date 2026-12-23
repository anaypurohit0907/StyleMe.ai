import { useMemo } from "react";
import { Image, StyleSheet, View } from "react-native";
import type { Garment } from "@styleme/schema";
import { rankPairCandidates } from "@styleme/engine";
import { paletteSwatch, radius, space } from "@styleme/design";
import { AnimatedPressable, Caption, Card, usePressFeedback } from "@/components/ui";
import { useTheme } from "@/lib/theme";

interface Props {
  current: Garment;
  wardrobe: Garment[];
  onPick: (id: string) => void;
}

/**
 * T-169 — "Pairs well with": top-3 pieces from the user's own wardrobe ranked
 * by the pure-TS pair-coherence head against the open garment. Silent without
 * embeddings (old captures / no data) — renders nothing rather than guessing.
 */
export function PairsWellWith({ current, wardrobe, onPick }: Props) {
  const ranked = useMemo(
    () => rankPairCandidates(current, wardrobe, 3),
    [current, wardrobe],
  );
  if (ranked.length === 0) return null;
  return (
    <Card style={{ gap: space.s }}>
      <Caption>Pairs well with</Caption>
      <View style={s.row}>
        {ranked.map(({ garment }) => (
          <PairTile key={garment.id} garment={garment} onPress={() => onPick(garment.id)} />
        ))}
      </View>
    </Card>
  );
}

function PairTile({ garment, onPress }: { garment: Garment; onPress: () => void }) {
  const t = useTheme();
  const fb = usePressFeedback();
  const label = `${garment.attrs.nickname ? `${garment.attrs.nickname}, ` : ""}${garment.attrs.slot}, ${garment.attrs.colors.join(" and ")}`;
  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={fb.onPressIn}
      onPressOut={fb.onPressOut}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Opens this piece"
      style={[s.tile, fb.style]}>
      {garment.photoRef ? (
        <Image
          source={{ uri: garment.photoRef }}
          style={[s.thumb, { backgroundColor: t.surfaceAlt }]}
          accessible={false}
        />
      ) : (
        <View
          style={[
            s.thumb,
            { backgroundColor: paletteSwatch[garment.attrs.colors[0] ?? ""] ?? t.surfaceAlt },
          ]}
        />
      )}
      <Caption>{garment.attrs.nickname ?? garment.attrs.slot}</Caption>
      <Caption>{garment.attrs.colors.join(" · ")}</Caption>
    </AnimatedPressable>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", gap: space.s },
  tile: { width: "31%", gap: 2 },
  thumb: { width: "100%", aspectRatio: 1, borderRadius: radius.sm },
});
