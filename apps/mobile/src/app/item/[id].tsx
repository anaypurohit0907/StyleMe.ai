import { useCallback, useEffect, useRef, useState } from "react";
import { Image, StyleSheet, TextInput, View } from "react-native";
import * as Haptics from "expo-haptics";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import type { Fit, Garment, GarmentAttrs, GarmentStatus, Material, Pattern, Season, Slot } from "@styleme/schema";
import { FabricClassSchema } from "@styleme/schema";
import { paletteSwatch, radius, space } from "@styleme/design";
import { Body, Btn, Caption, Card, Chip, Confirm, Screen, Scroll, Swatch, Title } from "@/components/ui";
import {
  deleteGarment,
  getGarment,
  listWearHistory,
  markGarmentWorn,
  setGarmentStatus,
  upsertGarment,
  type WearEntry,
} from "@/lib/db";
import { diffCorrections } from "@styleme/schema/corrections";
import { useTheme } from "@/lib/theme";
import { enqueueDeletion, enqueueLaundry } from "@/lib/sync-queue";
import { useToneProfile, voice } from "@/lib/tone";

/** React purity lint: keep the impure clock call out of the component body. */
const nowMs = () => Date.now();

const SLOTS: Slot[] = ["top", "bottom", "dress", "outerwear", "shoes", "accessory"];
const PATTERNS: Pattern[] = ["solid", "striped", "check", "floral", "graphic", "animal", "other"];
const FITS: Fit[] = ["slim", "regular", "relaxed", "oversized"];
const SEASONS: Season[] = ["warm", "cool", "all"];
const MATERIALS: Material[] = ["light", "medium", "heavy"];
const FABRIC_CLASSES = FabricClassSchema.options.filter((c) => c !== "__none__");
const COLOR_NAMES = Object.keys(paletteSwatch);

export default function ItemDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const tone = useToneProfile();
  // T-076: one short line after a status change — the wash promise kept visibly.
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const statusNoteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const t = useTheme();
  const [g, setG] = useState<Garment | null>(null);
  const [draft, setDraft] = useState<GarmentAttrs | null>(null);
  const [wear, setWear] = useState<WearEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(
    () => () => {
      if (statusNoteTimer.current) clearTimeout(statusNoteTimer.current);
    },
    [],
  );

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const item = await getGarment(id);
      setG(item);
      setDraft(item ? { ...item.attrs } : null);
      setWear(await listWearHistory(id));
      setLoadFailed(false);
    } catch {
      // T-120: a local read failure is not "not found" — offer retry.
      setLoadFailed(true);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function setStatus(status: GarmentStatus, laundry?: "in_wash" | "washed") {
    if (!id) return;
    setSaveError("");
    try {
      await setGarmentStatus([id], status);
      // T-138: "Wearing it today" is a wear — stamp lastWornAt so the
      // rotation cooldown and the "Last worn" line know about it.
      if (status === "in_use") {
        await markGarmentWorn(id, nowMs());
      }
      if (laundry) {
        await enqueueLaundry({
          garmentIds: [id],
          event: laundry,
          expectedAvailableAt: null,
          ts: nowMs(),
        });
      }
    } catch {
      // T-120: never a dead button / unhandled rejection on a local write fail.
      setSaveError("Couldn't update this piece — try again.");
      return;
    }
    // T-076: say what happened — the rested-days number comes from the real
    // lastWornAt, never invented; without a date the line stays plain.
    if (laundry === "washed") {
      const days = g?.lastWornAt
        ? Math.max(1, Math.round((nowMs() - g.lastWornAt) / 86_400_000))
        : null;
      setStatusNote(
        days !== null
          ? voice("narrate_wash_back", tone, id).replace("{d}", String(days))
          : voice("narrate_wash_back_plain", tone, id),
      );
    } else if (laundry === "in_wash") {
      setStatusNote(voice("narrate_wash_sent", tone, id));
    }
    if (statusNoteTimer.current) clearTimeout(statusNoteTimer.current);
    statusNoteTimer.current = setTimeout(() => setStatusNote(null), 3000);
    // "Washed it" / "back in the closet" is a small win — mark it with the
    // success haptic.
    if (status === "available") {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    await load();
  }

  async function remove() {
    if (!id) return;
    setConfirmingDelete(false);
    try {
      await deleteGarment(id);
      // T-125: the local row is gone; make sure D1 hears about it too.
      // Best-effort like the rest of the queue — never blocks the back-nav.
      void enqueueDeletion(id);
      router.back();
    } catch {
      setSaveError("Couldn't delete this piece — try again.");
    }
  }

  async function saveTags() {
    if (!g || !draft) return;
    setSaving(true);
    setSaveError("");
    try {
      const corrections = [...g.corrections, ...diffCorrections(g.attrs, draft)];
      await upsertGarment({ ...g, attrs: draft, corrections });
      setG({ ...g, attrs: draft, corrections });
      router.back();
    } catch {
      // T-074: a local write failure must never leave Save spinning forever.
      setSaveError("Couldn't save these tags — try again. Nothing leaves this phone.");
    } finally {
      setSaving(false);
    }
  }

  function patch(p: Partial<GarmentAttrs>) {
    setDraft((cur) => (cur ? { ...cur, ...p } : cur));
  }

  // T-159: the wash band is only valid while the fabric class is denim —
  // moving the class off denim (or clearing it) voids the stale read.
  function setFabric(f: GarmentAttrs["fabric"]) {
    patch(f && f.class === "denim" ? { fabric: f } : { fabric: f, denim: undefined });
  }

  function toggleColor(c: string) {
    setDraft((cur) => {
      if (!cur) return cur;
      const has = cur.colors.includes(c as never);
      const next = has ? cur.colors.filter((x) => x !== c) : [...cur.colors, c].slice(-2);
      return { ...cur, colors: next as GarmentAttrs["colors"] };
    });
  }

  if (!g || !draft) {
    return (
      <Screen>
        <Scroll>
          <Title>{loadFailed ? "Couldn't open this piece." : "Not found."}</Title>
          {loadFailed ? (
            <>
              <Caption>Try again — nothing was changed.</Caption>
              <Btn label="Try again" onPress={() => void load()} />
            </>
          ) : null}
          <Btn label="Back" variant="ghost" onPress={() => router.back()} />
        </Scroll>
      </Screen>
    );
  }

  return (
    <Screen>
      <Scroll>
        <Title>{draft.slot}</Title>
        <Caption>
          {draft.colors.join(" / ")} · {draft.pattern} · {draft.fit} · formality {draft.formality}/5
          {draft.subtype ? ` · ${draft.subtype}` : ""}
        </Caption>
        {g.photoRef ? (
          <Image
            source={{ uri: g.photoRef }}
            style={s.img}
            accessibilityLabel={`Photo of your ${g.attrs.slot}`}
          />
        ) : (
          <View style={[s.img, { backgroundColor: paletteSwatch[draft.colors[0]] ?? t.surfaceAlt }]} />
        )}

        <Card style={{ gap: space.s }}>
          <Caption>Status</Caption>
          <Title>{g.status.replace("_", " ")}</Title>
          {g.lastWornAt && <Caption>Last worn {new Date(g.lastWornAt).toLocaleDateString()}</Caption>}
        </Card>

        <Card style={{ gap: space.s }}>
          <Caption>Name</Caption>
          <TextInput
            value={draft.nickname ?? ""}
            onChangeText={(v) => patch({ nickname: v.slice(0, 64) })}
            placeholder="Give it a name — optional"
            placeholderTextColor={t.inkFaint}
            accessibilityLabel="Name, optional"
            style={[s.input, { backgroundColor: t.surface, borderColor: t.line, color: t.ink }]}
          />
        </Card>

        <Card style={{ gap: space.s }}>
          <Caption>Wear history</Caption>
          {wear.length === 0 ? (
            <Caption>No wears logged yet.</Caption>
          ) : (
            wear.map((w) => (
              <View key={`${w.wornAt}-${w.occasion ?? "none"}`} style={s.rowBetween}>
                <Body>{new Date(w.wornAt).toLocaleDateString()}</Body>
                <Caption>{w.occasion ?? "—"}</Caption>
              </View>
            ))
          )}
        </Card>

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

        {/* T-134: the rest of the editable tags — capture promises "fix every tag". */}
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

        {saveError ? (
          <Card style={{ gap: space.s, borderColor: t.bad }}>
            <Caption>{saveError}</Caption>
          </Card>
        ) : null}
        <Btn label="Save tags" onPress={() => void saveTags()} loading={saving} />

        {g.status === "in_wash" ? (
          <Btn
            label="I washed it — back in rotation"
            onPress={() => void setStatus("available", "washed")}
          />
        ) : g.status === "in_use" ? (
          <Btn label="Back in the closet" onPress={() => void setStatus("available")} />
        ) : (
          <>
            <Btn label="Wearing it today" variant="ghost" onPress={() => void setStatus("in_use")} />
            <Btn
              label="Send to laundry"
              variant="ghost"
              onPress={() => void setStatus("in_wash", "in_wash")}
            />
          </>
        )}
        {statusNote ? <Caption>{statusNote}</Caption> : null}
        <Btn label="Delete piece" variant="danger" onPress={() => setConfirmingDelete(true)} />
        <Btn label="Back" variant="ghost" onPress={() => router.back()} />
      </Scroll>
      <Confirm
        visible={confirmingDelete}
        title="Delete this piece?"
        body="It disappears from your wardrobe and recommendations. This can't be undone."
        confirmLabel="Delete"
        danger
        onConfirm={() => void remove()}
        onCancel={() => setConfirmingDelete(false)}
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  img: { width: "100%", aspectRatio: 0.8, borderRadius: radius.md },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: space.s, alignItems: "center" },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    fontSize: 16,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
