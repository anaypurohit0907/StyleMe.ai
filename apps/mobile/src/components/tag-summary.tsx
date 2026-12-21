import { StyleSheet, View } from "react-native";
import type { GarmentAttrs } from "@styleme/schema";
import { paletteSwatch, radius, space } from "@styleme/design";
import { Caption, Card, Title } from "@/components/ui";
import { useTheme } from "@/lib/theme";

/**
 * T-177 — compact read-only tag summary for the capture review card. The full
 * TagEditors stay one tap away ("Edit tags"); this keeps the 30-photo confirm
 * flow from scrolling past 55+ editor controls to reach Save.
 */
export function TagSummary({ attrs }: { attrs: GarmentAttrs }) {
  const t = useTheme();
  const fabric = attrs.fabric?.class;
  return (
    <Card style={{ gap: space.s }}>
      <View style={s.rowBetween}>
        <Title>
          {attrs.slot}
          {attrs.subtype ? ` · ${attrs.subtype}` : ""}
        </Title>
        <Caption>{attrs.formality}/5</Caption>
      </View>
      <View style={s.colors}>
        {attrs.colors.map((c) => (
          <View
            key={c}
            style={[
              s.dot,
              {
                backgroundColor: paletteSwatch[c] ?? t.surfaceAlt,
                borderColor: t.line,
              },
            ]}
          />
        ))}
        <Caption>
          {attrs.colors.join(" · ")}
          {attrs.colorHsv && attrs.colorHsv.length > 0 ? " · custom shade" : ""}
        </Caption>
      </View>
      <Caption>
        {attrs.pattern} · {attrs.fit} · {attrs.season} · {attrs.material}
        {fabric ? ` · ${fabric}` : ""}
      </Caption>
    </Card>
  );
}

const s = StyleSheet.create({
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: space.s },
  colors: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: space.xs },
  dot: {
    width: 18,
    height: 18,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
