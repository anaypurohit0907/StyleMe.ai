/**
 * T-210: full-spectrum color picker in a bottom-sheet modal.
 *
 * T-166 shipped the HSV tracks behind a small inline chip, which read as
 * "just the palette" on device. The picker is now a prominent action that
 * opens a sheet with room to drag: hue + saturation + brightness tracks,
 * live preview, nearest palette anchor, and the precise HSV persisted via
 * `colorHsv` (engine rules still match the anchor).
 */
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, space } from "@styleme/design";
import { Caption, Title } from "@/components/ui";
import { ColorSpectrumPicker } from "@/components/color-spectrum";
import { useTheme } from "@/lib/theme";
import type { Hsv } from "@/lib/color-spectrum";

export function ColorPickerModal({
  visible,
  initial,
  onPick,
  onClose,
}: {
  visible: boolean;
  initial?: Hsv;
  onPick: (hsv: Hsv, anchorName: string) => void;
  onClose: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent>
      <View style={s.root}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: t.overlayStrong }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close color picker"
        />
        <View
          style={[
            s.sheet,
            {
              backgroundColor: t.surface,
              borderColor: t.line,
              paddingBottom: Math.max(insets.bottom, space.l),
            },
          ]}>
          <View style={[s.handle, { backgroundColor: t.line }]} />
          <Title>Pick any color</Title>
          <Caption>Drag hue, then tune saturation and brightness — any shade works.</Caption>
          <ColorSpectrumPicker initial={initial} onPick={onPick} onClose={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.m,
    paddingTop: space.s,
    gap: space.s,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: space.xs,
  },
});
