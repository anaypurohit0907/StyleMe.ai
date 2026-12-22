import { StyleSheet, View } from "react-native";
import type { GarmentAttrs } from "@styleme/schema";
import { paletteSwatch, radius, space } from "@styleme/design";
import { Caption, Card, Title } from "@/components/ui";
import { useTheme } from "@/lib/theme";

/**
 * T-177 — compact read-only tag summary for the capture review card. The full
 * TagEditors stay one tap away ("Edit tags"); this keeps the 30-photo confirm
 * flow from scrolling past 55+ editor controls to reach Save.
 *
 * T-168c: `changed` lists the tag fields the post-cutout-edit re-tag flipped
 * (diff vs the pre-edit chips). Changed rows get an accent dot and the card
 * an accent border, so a re-read is never silent (plan §6 risk 3). Copy is
 * taste-gated (Vesper).
 */
export function TagSummary({
  attrs,
  changed = [],
}: {
  attrs: GarmentAttrs;
  changed?: readonly string[];
}) {
  const t = useTheme();
  const fabric = attrs.fabric?.class;
  const mark = (f: string) => changed.includes(f);
  const anyChanged =
    mark("slot") ||
    mark("subtype") ||
    mark("colors") ||
    mark("formality") ||
    ["pattern", "fit", "season", "material", "fabric"].some(mark);
  return (
    <Card style={{ gap: space.s, ...(anyChanged ? { borderColor: t.accent } : {}) }}>
      <View style={s.rowBetween}>
        <View style={s.rowInline}>
          <Title>
            {attrs.slot}
            {attrs.subtype ? ` · ${attrs.subtype}` : ""}
          </Title>
          {mark("slot") || mark("subtype") ? <View style={[s.mark, { backgroundColor: t.accent }]} /> : null}
        </View>
        <Caption style={mark("formality") ? { color: t.accent } : undefined}>
          {attrs.formality}/5
        </Caption>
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
        {mark("colors") ? <View style={[s.mark, { backgroundColor: t.accent }]} /> : null}
      </View>
      <View style={s.rowInline}>
        <Caption style={{ flexShrink: 1 }}>
          {attrs.pattern} · {attrs.fit} · {attrs.season} · {attrs.material}
          {fabric ? ` · ${fabric}` : ""}
        </Caption>
        {["pattern", "fit", "season", "material", "fabric"].some(mark) ? (
          <View style={[s.mark, { backgroundColor: t.accent }]} />
        ) : null}
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: space.s },
  rowInline: { flexDirection: "row", alignItems: "center", gap: space.xs },
  colors: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: space.xs },
  dot: {
    width: 18,
    height: 18,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  mark: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
  },
});
