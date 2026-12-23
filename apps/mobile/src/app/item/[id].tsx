import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Image, StyleSheet, TextInput, View } from "react-native";
import * as Haptics from "expo-haptics";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import type { Garment, GarmentAttrs, GarmentStatus } from "@styleme/schema";
import { TagEditors } from "@/components/tag-editors";
import { PairsWellWith } from "@/components/pairs-well-with";
import { occasionLabel, paletteSwatch, radius, space } from "@styleme/design";
import { Body, Btn, Caption, Card, Confirm, Screen, Scroll, Title } from "@/components/ui";
import {
  deleteGarment,
  getGarment,
  listGarments,
  listWearHistory,
  markGarmentWorn,
  setGarmentStatus,
  upsertGarment,
  type WearEntry,
} from "@/lib/db";
import { applyCorrections, diffCorrections } from "@styleme/schema/corrections";
import { useTheme } from "@/lib/theme";
import { enqueueDeletion, enqueueLaundry } from "@/lib/sync-queue";
import { retagGarment } from "@/lib/retag";
import { useToneProfile, voice } from "@/lib/tone";

/** React purity lint: keep the impure clock call out of the component body. */
const nowMs = () => Date.now();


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
  const [wardrobe, setWardrobe] = useState<Garment[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [retagging, setRetagging] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmingReread, setConfirmingReread] = useState(false);
  // T-273: one synchronous guard for every async action on this screen —
  // rapid taps must never double-enqueue laundry/wear or race Save/Delete.
  const [actionBusy, setActionBusy] = useState(false);
  const actionBusyRef = useRef(false);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  useEffect(
    () => () => {
      if (statusNoteTimer.current) clearTimeout(statusNoteTimer.current);
    },
    [],
  );

  /**
   * keepDraft (T-198): a status action never touches attrs, so a dirty
   * draft (unsaved tag/nickname edits) survives its refresh. The focus and
   * re-read paths pass nothing — a fresh screen or a fresh read is a fresh
   * draft (the re-read one is guarded by the T-195 confirm).
   */
  const load = useCallback(async (keepDraft = false) => {
    if (!id) return;
    try {
      const item = await getGarment(id);
      setG(item);
      if (!keepDraft) setDraft(item ? { ...item.attrs } : null);
      setWear(await listWearHistory(id));
      setWardrobe(await listGarments());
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

  const dirty = !!g && !!draft && diffCorrections(g.attrs, draft).length > 0;

  // T-273: hardware back gets the same unsaved-edit guard as the Back button;
  // while an action is in flight, swallow back so writes can't be orphaned.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (actionBusyRef.current) return true;
      if (dirty) {
        setConfirmingDiscard(true);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [dirty]);

  function beginAction(): boolean {
    if (actionBusyRef.current) return false;
    actionBusyRef.current = true;
    setActionBusy(true);
    return true;
  }

  function endAction() {
    actionBusyRef.current = false;
    setActionBusy(false);
  }

  function requestBack() {
    if (actionBusyRef.current) return;
    if (dirty) {
      setConfirmingDiscard(true);
      return;
    }
    router.back();
  }

  /**
   * T-175: Re-read this piece's photo — refreshes the on-device tag read
   * (slot/pattern/fit/formality/material) and persists the embedding so
   * pair-matching and style register work on pre-fix items. User
   * corrections are re-applied on the fresh read; failures keep the old
   * tags verbatim.
   */
  async function rereadPhoto() {
    if (!g || !beginAction()) return;
    setRetagging(true);
    setSaveError("");
    try {
      const r = await retagGarment(g);
      if (!r.ok) {
        setSaveError("Couldn't re-read this piece — try again.");
      } else {
        await load();
      }
    } catch {
      setSaveError("Couldn't re-read this piece — try again.");
    } finally {
      setRetagging(false);
      endAction();
    }
  }

  /** T-195: Re-read replaces the draft with the fresh DB read; guard unsaved edits. */
  function onRereadPress() {
    if (actionBusyRef.current) return;
    if (dirty) {
      setConfirmingReread(true);
      return;
    }
    void rereadPhoto();
  }

  async function setStatus(status: GarmentStatus, laundry?: "in_wash" | "washed") {
    if (!id || !beginAction()) return;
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
      // T-198: keep the in-progress draft — status never touches attrs.
      await load(true);
    } catch {
      // T-120: never a dead button / unhandled rejection on a local write fail.
      setSaveError("Couldn't update this piece — try again.");
    } finally {
      endAction();
    }
  }

  async function remove() {
    if (!id || !beginAction()) return;
    setConfirmingDelete(false);
    try {
      await deleteGarment(id);
      // T-125: the local row is gone; make sure D1 hears about it too.
      // Best-effort like the rest of the queue — never blocks the back-nav.
      void enqueueDeletion(id);
      router.back();
    } catch {
      setSaveError("Couldn't delete this piece — try again.");
    } finally {
      endAction();
    }
  }

  async function saveTags() {
    if (!g || !draft || !beginAction()) return;
    setSaving(true);
    setSaveError("");
    try {
      // T-198: merge onto the CURRENT row — never the load-time snapshot.
      // A re-read (or the app-start backfill) may have persisted fresh
      // attrs + embedding since load; writing the stale row whole would
      // roll it back. Same principle as mergeRetag (T-189/T-190).
      const current = await getGarment(id);
      if (!current) {
        setSaveError("This piece no longer exists — nothing was saved.");
        return;
      }
      // The user's edits, vs what they saw — applied onto the current
      // attrs so a concurrent fresh read keeps every field the user
      // didn't touch (applyCorrections does the per-field validation,
      // incl. the colors/colorHsv same-timestamp pairing, T-173).
      const edits = diffCorrections(g.attrs, draft);
      const attrs = applyCorrections(current.attrs, edits);
      // Append only what this save actually changed in the row — when the
      // fresh read already agrees with the user, no correction is added
      // (no-op rows would be pure noise for the corrections flywheel).
      const corrections = [...current.corrections, ...diffCorrections(current.attrs, attrs)];
      const next = { ...current, attrs, corrections };
      await upsertGarment(next);
      setG(next);
      router.back();
    } catch {
      // T-074: a local write failure must never leave Save spinning forever.
      setSaveError("Couldn't save these tags — try again. Nothing leaves this phone.");
    } finally {
      setSaving(false);
      endAction();
    }
  }

  function patch(p: Partial<GarmentAttrs>) {
    setDraft((cur) => (cur ? { ...cur, ...p } : cur));
  }


  if (!g || !draft) {
    return (
      <Screen>
        <Scroll keyboardShouldPersistTaps="handled">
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
      <Scroll keyboardShouldPersistTaps="handled">
        <Title>{draft.nickname?.trim() || draft.slot}</Title>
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

        <PairsWellWith
          current={g}
          wardrobe={wardrobe}
          onPick={(nextId) => router.push(`/item/${nextId}`)}
        />

        {/* T-193: manual re-read sits near the photo/status header (above the
            full editor stack) so it is discoverable without scrolling past
            55 controls; hidden when the photo is gone. */}
        {g.photoRef ? (
          <Btn label="Re-read photo" variant="ghost" onPress={onRereadPress} loading={retagging} disabled={actionBusy} />
        ) : null}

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
                <Caption>{w.occasion ? (occasionLabel[w.occasion] ?? w.occasion) : "—"}</Caption>
              </View>
            ))
          )}
        </Card>

        {/* T-165: the tag editors live in components/tag-editors.tsx now —
            shared verbatim with the capture review card. */}
        <TagEditors draft={draft} patch={patch} />

        {saveError ? (
          <Card style={{ gap: space.s, borderColor: t.bad }}>
            <Caption>{saveError}</Caption>
          </Card>
        ) : null}
        <Btn label="Save tags" onPress={() => void saveTags()} loading={saving} disabled={actionBusy} />

        {g.status === "in_wash" ? (
          <Btn
            label="I washed it — back in rotation"
            onPress={() => void setStatus("available", "washed")}
            disabled={actionBusy}
          />
        ) : g.status === "in_use" ? (
          <Btn label="Back in the closet" onPress={() => void setStatus("available")} disabled={actionBusy} />
        ) : (
          <>
            <Btn label="Wearing it today" variant="ghost" onPress={() => void setStatus("in_use")} disabled={actionBusy} />
            <Btn
              label="Send to laundry"
              variant="ghost"
              onPress={() => void setStatus("in_wash", "in_wash")}
              disabled={actionBusy}
            />
          </>
        )}
        {statusNote ? <Caption>{statusNote}</Caption> : null}
        <Btn label="Delete piece" variant="danger" onPress={() => setConfirmingDelete(true)} disabled={actionBusy} />
        <Btn label="Back" variant="ghost" onPress={requestBack} disabled={actionBusy} />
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
      <Confirm
        visible={confirmingReread}
        title="Re-read this photo?"
        body="Your unsaved tag changes will be replaced by the fresh read."
        confirmLabel="Re-read"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setConfirmingReread(false);
          void rereadPhoto();
        }}
        onCancel={() => setConfirmingReread(false)}
      />
      <Confirm
        visible={confirmingDiscard}
        title="Discard changes?"
        body="Your edits to this piece haven't been saved."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        danger
        onConfirm={() => {
          setConfirmingDiscard(false);
          router.back();
        }}
        onCancel={() => setConfirmingDiscard(false)}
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
