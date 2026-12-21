/**
 * Shared tag editors (T-165) — one component, two surfaces: the item sheet
 * and the capture review card. Every auto-tagged attribute is editable as a
 * chip BEFORE saving; corrections made here ride the T-008/T-135 flywheel.
 *
 * Extracted verbatim from `app/item/[id].tsx` (behavior-identical — same
 * COLOR_NAMES source, same toggleColor last-2 semantics, same styles); the
 * review card reuses it so "confirm each piece as you shoot" edits the same
 * widgets the user already knows from the item sheet.
 */
import { StyleSheet, TextInput, View } from "react-native";
import { FabricClassSchema, type Fit, type GarmentAttrs, type Material, type Pattern, type Season, type Slot } from "@styleme/schema";
import { paletteSwatch, radius, space } from "@styleme/design";
import { Caption, Card, Chip, Swatch } from "@/components/ui";
import { useTheme } from "@/lib/theme";

export const SLOTS: Slot[] = ["top", "bottom", "dress", "outerwear", "shoes", "accessory"];
export const PATTERNS: Pattern[] = ["solid", "striped", "check", "floral", "graphic", "animal", "other"];
export const FITS: Fit[] = ["slim", "regular", "relaxed", "oversized"];
export const SEASONS: Season[] = ["warm", "cool", "all"];
export const MATERIALS: Material[] = ["light", "medium", "heavy"];
export const FABRIC_CLASSES = FabricClassSchema.options.filter((c) => c !== "__none__");
export const COLOR_NAMES = Object.keys(paletteSwatch);

const s = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: space.s, alignItems: "center" },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
  },
});

type Patch = (p: Partial<GarmentAttrs>) => void;

export function TagEditors({ draft, patch }: { draft: GarmentAttrs; patch: Patch }): React.JSX.Element {
  const t = useTheme();

  /** T-159: the wash band is only valid while the fabric class is denim —
   *  moving the class off denim (or clearing it) voids the stale read.
   *  Shared with the capture review card so both surfaces stay consistent. */
  function setFabric(f: GarmentAttrs["fabric"]) {
    patch(f && f.class === "denim" ? { fabric: f } : { fabric: f, denim: undefined });
  }

  function toggleColor(c: string) {
    // Verbatim item-sheet semantics: newest color wins, keep the LAST 2.
    const has = draft.colors.includes(c as never);
    const next = has ? draft.colors.filter((x) => x !== c) : [...draft.colors, c].slice(-2);
    patch({ colors: next as GarmentAttrs["colors"] });
  }

  return (
    <>
      <Card style={{ gap: space.s }}>
        <Caption>Slot</Caption>
        <View style={s.wrap}>
          {SLOTS.map((v) => (
            <Chip key={v} label={v} selected={draft.slot === v} onPress={() => patch({ slot: v })} />
          ))}
        </View>
      </Card>

      <Card style={{ gap: space.s }}>
        <Caption>Colors (up to 2)</Caption>
        <View style={s.wrap}>
          {COLOR_NAMES.map((c) => (
            <Swatch
              key={c}
              color={paletteSwatch[c]}
              label={c}
              selected={draft.colors.includes(c as never)}
              onPress={() => toggleColor(c)}
            />
          ))}
        </View>
      </Card>

      <Card style={{ gap: space.s }}>
        <Caption>Pattern / fit</Caption>
        <View style={s.wrap}>
          {PATTERNS.map((v) => (
            <Chip key={v} label={v} selected={draft.pattern === v} onPress={() => patch({ pattern: v })} />
          ))}
        </View>
        <View style={s.wrap}>
          {FITS.map((v) => (
            <Chip key={v} label={v} selected={draft.fit === v} onPress={() => patch({ fit: v })} />
          ))}
        </View>
      </Card>

      <Card style={{ gap: space.s }}>
        <Caption>Formality</Caption>
        <View style={s.wrap}>
          {[1, 2, 3, 4, 5].map((v) => (
            <Chip
              key={v}
              label={`${v}`}
              selected={draft.formality === v}
              onPress={() => patch({ formality: v as GarmentAttrs["formality"] })}
            />
          ))}
        </View>
        {/* T-111: bare 1–5 numbers mean nothing to a stranger — anchor the scale. */}
        <Caption>1 = loungewear · 3 = smart casual · 5 = formal</Caption>
      </Card>

      <Card style={{ gap: space.s }}>
        <Caption>Season</Caption>
        <View style={s.wrap}>
          {SEASONS.map((v) => (
            <Chip key={v} label={v} selected={draft.season === v} onPress={() => patch({ season: v })} />
          ))}
        </View>
      </Card>

      <Card style={{ gap: space.s }}>
        <Caption>Material</Caption>
        <View style={s.wrap}>
          {MATERIALS.map((v) => (
            <Chip
              key={v}
              label={v}
              selected={draft.material === v}
              onPress={() => patch({ material: v })}
            />
          ))}
        </View>
      </Card>

      <Card style={{ gap: space.s }}>
        <Caption>Subtype</Caption>
        <TextInput
          value={draft.subtype ?? ""}
          onChangeText={(v) => patch({ subtype: v.slice(0, 32) || undefined })}
          placeholder="e.g. t-shirt, button-down, sneakers — optional"
          placeholderTextColor={t.inkFaint}
          accessibilityLabel="Subtype, optional"
          style={[s.input, { backgroundColor: t.surface, borderColor: t.line, color: t.ink }]}
        />
      </Card>

      <Card style={{ gap: space.s }}>
        <Caption>Fabric</Caption>
        <View style={s.wrap}>
          <Chip
            label="none"
            selected={!draft.fabric || draft.fabric.class === "__none__"}
            onPress={() => setFabric(undefined)}
          />
          {FABRIC_CLASSES.map((v) => (
            <Chip
              key={v}
              label={v}
              selected={draft.fabric?.class === v}
              onPress={() => setFabric({ class: v, confidence: 1 })}
            />
          ))}
        </View>
      </Card>
    </>
  );
}
