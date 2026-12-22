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
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  FabricClassSchema,
  FitSchema,
  PatternSchema,
  type ColorName,
  type Fit,
  type GarmentAttrs,
  type Material,
  type Pattern,
  type Season,
  type Slot,
} from "@styleme/schema";
import { paletteSwatch, space } from "@styleme/design";
import { Btn, Caption, Card, Chip, Swatch } from "@/components/ui";
import { ColorPickerModal } from "@/components/color-picker-modal";
import { SubtypePicker } from "@/components/subtype-picker";
import { FitPreview, PatternPreview, PreviewChip } from "@/components/tag-previews";
import { hexToRgb, rgbToHsv, type Hsv } from "@/lib/color-spectrum";
import { useTheme } from "@/lib/theme";

export const SLOTS: Slot[] = ["top", "bottom", "dress", "outerwear", "shoes", "accessory"];
// T-166: single source = schema enums (expanded pattern/fit vocabularies).
export const PATTERNS: Pattern[] = [...PatternSchema.options];
export const FITS: Fit[] = [...FitSchema.options];
export const SEASONS: Season[] = ["warm", "cool", "all"];
export const MATERIALS: Material[] = ["light", "medium", "heavy"];
export const FABRIC_CLASSES = FabricClassSchema.options.filter((c) => c !== "__none__");
export const COLOR_NAMES = Object.keys(paletteSwatch);

const s = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: space.s, alignItems: "center" },
});

type Patch = (p: Partial<GarmentAttrs>) => void;

/** Palette anchor hex -> HSV (for parallel colorHsv bookkeeping). */
function hsvForAnchor(name: string): Hsv {
  const [r, g, b] = hexToRgb(paletteSwatch[name] ?? "#000000");
  return rgbToHsv(r, g, b);
}

export function TagEditors({
  draft,
  patch,
  changed = [],
}: {
  draft: GarmentAttrs;
  patch: Patch;
  /** T-168c: fields the post-edit re-tag flipped — their cards get an accent
   *  border so a re-read is never silent (plan §6). Copy is taste-gated. */
  changed?: readonly string[];
}): React.JSX.Element {
  const t = useTheme();
  const [pickerOpen, setPickerOpen] = useState(false);
  const ch = (f: string) => changed.includes(f);
  const cardStyle = (fields: string[]): { gap: number; borderColor: string } => ({
    gap: space.s,
    borderColor: fields.some(ch) ? t.accent : t.line,
  });

  /** T-159: the wash band is only valid while the fabric class is denim —
   *  moving the class off denim (or clearing it) voids the stale read.
   *  Shared with the capture review card so both surfaces stay consistent. */
  function setFabric(f: GarmentAttrs["fabric"]) {
    patch(f && f.class === "denim" ? { fabric: f } : { fabric: f, denim: undefined });
  }

  function toggleColor(c: string) {
    // Newest color wins, keep the LAST 3 (schema max 3 — T-210 multi-color).
    // T-166: keep optional colorHsv parallel when it is present.
    // T-179: never deselect the last remaining color — attrs.colors requires
    // at least one entry (schema min 1; empty colors break backup restore +
    // worker sync validation).
    const has = draft.colors.includes(c as never);
    if (has && draft.colors.length <= 1) return;
    const baseHsv: Hsv[] | null = draft.colorHsv
      ? draft.colorHsv.map((x) => ({ h: x.h, s: x.s, v: x.v }))
      : null;
    if (has) {
      const idx = draft.colors.indexOf(c as never);
      const next = draft.colors.filter((x) => x !== c);
      if (baseHsv) {
        const nextHsv = baseHsv.filter((_, i) => i !== idx);
        patch({
          colors: next as GarmentAttrs["colors"],
          ...(nextHsv.length > 0 ? { colorHsv: nextHsv } : { colorHsv: undefined }),
        });
      } else {
        patch({ colors: next as GarmentAttrs["colors"] });
      }
      return;
    }
    const next = [...draft.colors, c].slice(-3);
    if (baseHsv) {
      patch({
        colors: next as GarmentAttrs["colors"],
        colorHsv: [...baseHsv, hsvForAnchor(c)].slice(-3),
      });
    } else {
      patch({ colors: next as GarmentAttrs["colors"] });
    }
  }

  /** T-166: full-spectrum pick — store the precise HSV + its nearest anchor. */
  function pickCustomColor(hsv: Hsv, anchorName: string) {
    const anchor = anchorName as ColorName;
    const aligned: Hsv[] = draft.colors.map((c, i) => {
      const existing = draft.colorHsv?.[i];
      return existing ? { h: existing.h, s: existing.s, v: existing.v } : hsvForAnchor(c);
    });
    const idx = draft.colors.indexOf(anchor);
    let nextColors: string[];
    let nextHsv: Hsv[];
    if (idx >= 0) {
      nextColors = [...draft.colors];
      nextHsv = [...aligned];
      nextHsv[idx] = hsv;
    } else {
      nextColors = [...draft.colors, anchor].slice(-3);
      nextHsv = [...aligned, hsv].slice(-3);
    }
    patch({
      colors: nextColors as GarmentAttrs["colors"],
      colorHsv: nextHsv.map((x) => ({
        h: Math.round(x.h * 10) / 10,
        s: Math.round(x.s * 1000) / 1000,
        v: Math.round(x.v * 1000) / 1000,
      })),
    });
    setPickerOpen(false);
  }

  return (
    <>
      <Card style={cardStyle(["slot"])}>
        <Caption>Slot</Caption>
        <View style={s.wrap}>
          {SLOTS.map((v) => (
            <Chip key={v} label={v} selected={draft.slot === v} onPress={() => patch({ slot: v })} />
          ))}
        </View>
      </Card>

      <Card style={cardStyle(["colors"])}>
        <Caption>Colors (up to 3)</Caption>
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
        <Caption>Selected: {draft.colors.join(" + ")}</Caption>
        <Btn label="Pick any color" onPress={() => setPickerOpen(true)} />
        {draft.colorHsv && draft.colorHsv.length > 0 ? (
          <Caption>Custom shade saved — outfit rules match its closest palette color.</Caption>
        ) : null}
        <ColorPickerModal
          visible={pickerOpen}
          initial={
            draft.colorHsv && draft.colorHsv.length > 0
              ? draft.colorHsv[draft.colorHsv.length - 1]
              : draft.colors.length > 0
                ? hsvForAnchor(draft.colors[draft.colors.length - 1]!)
                : undefined
          }
          onPick={pickCustomColor}
          onClose={() => setPickerOpen(false)}
        />
      </Card>

      <Card style={cardStyle(["pattern", "fit"])}>
        <Caption>Pattern</Caption>
        <View style={s.wrap}>
          {PATTERNS.map((v) => (
            <PreviewChip
              key={v}
              label={v}
              selected={draft.pattern === v}
              onPress={() => patch({ pattern: v })}>
              <PatternPreview
                pattern={v}
                tint={paletteSwatch[draft.colors[0] ?? "grey"] ?? "#808082"}
              />
            </PreviewChip>
          ))}
        </View>
        <Caption>Fit</Caption>
        <View style={s.wrap}>
          {FITS.map((v) => (
            <PreviewChip
              key={v}
              label={v}
              selected={draft.fit === v}
              onPress={() => patch({ fit: v })}>
              <FitPreview fit={v} />
            </PreviewChip>
          ))}
        </View>
      </Card>

      <Card style={cardStyle(["formality"])}>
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

      <Card style={cardStyle(["season"])}>
        <Caption>Season</Caption>
        <View style={s.wrap}>
          {SEASONS.map((v) => (
            <Chip key={v} label={v} selected={draft.season === v} onPress={() => patch({ season: v })} />
          ))}
        </View>
      </Card>

      <Card style={cardStyle(["material"])}>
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

      <Card style={cardStyle(["subtype"])}>
        <Caption>Subtype</Caption>
        <SubtypePicker
          value={draft.subtype}
          onChange={(v) => patch({ subtype: v })}
          slot={draft.slot}
        />
        <Caption>Type to search — model classes first; anything you type is kept.</Caption>
      </Card>

      <Card style={cardStyle(["fabric"])}>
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
