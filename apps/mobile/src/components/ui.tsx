/**
 * Small UI kit. One accent, 8pt grid, one radius language.
 * Every screen gets exactly one primary action.
 */
import { useCallback, useEffect, useRef, type ComponentRef, type ReactNode } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Animated, {
  SnappySpringConfig,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { BlurTargetView } from "expo-blur";
import { useFocusEffect } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, space, type } from "@styleme/design";
import { useTheme } from "@/lib/theme";
import { useBlurTarget } from "@/lib/blur-target";

/** Reanimated 4 has no built-in Animated Pressable — build it once. */
export const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Shared press feedback: scale 0.97 + opacity dip, spring-settled, skipped
 * entirely when the OS reduce-motion setting is on. Springs fire from the
 * press handlers and the animated style is a plain shared-value read —
 * no animation churn inside the worklet, no shared-value writes during
 * render (React Compiler clean).
 */
export function usePressFeedback(opts?: { disabled?: boolean }) {
  const disabled = opts?.disabled ?? false;
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const reduce = useReducedMotion();

  // Disabled look settles via effect — never a shared-value write mid-render.
  useEffect(() => {
    opacity.value = withTiming(disabled ? 0.4 : 1, { duration: 90 });
    if (disabled) scale.value = 1;
  }, [disabled, opacity, scale]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const canMove = !reduce && !disabled;
  return {
    style,
    /* eslint-disable react-hooks/immutability -- reanimated SharedValues
       are write-by-design (`.value =` is the library's setter); the rule
       misreads press-handler mutations as render-scope immutability. */
    onPressIn: () => {
      if (!canMove) return;
      scale.value = withSpring(0.97, SnappySpringConfig);
      opacity.value = withTiming(0.85, { duration: 90 });
    },
    onPressOut: () => {
      if (!canMove) return;
      scale.value = withSpring(1, SnappySpringConfig);
      opacity.value = withTiming(1, { duration: 90 });
    },
    /* eslint-enable react-hooks/immutability */
  };
}

export function Screen({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const setTargetRef = useBlurTarget()?.setTargetRef;
  const targetRef = useRef<ComponentRef<typeof View>>(null);
  // Register after mount (refs are attached) and again on focus. The mount
  // effect is what makes the first BlurView attach; focus handles tab switches.
  useEffect(() => {
    setTargetRef?.(targetRef);
  }, [setTargetRef]);
  useFocusEffect(
    useCallback(() => {
      // Ref object is stable even if the native view is still mounting; the
      // BlurView remounts on version bump once the target exists.
      setTargetRef?.(targetRef);
      return undefined;
    }, [setTargetRef]),
  );
  return (
    <BlurTargetView ref={targetRef} style={[s.screen, { backgroundColor: t.bg }, style]}>
      <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
        {children}
      </SafeAreaView>
    </BlurTargetView>
  );
}

export function Scroll({
  children,
  style,
  keyboardShouldPersistTaps,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  keyboardShouldPersistTaps?: "always" | "never" | "handled";
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  // The dark tab bar is an absolute glass overlay; keep the last card clear
  // of it. Light mode keeps the original layout/padding.
  const tabBarSpace = t.isDark ? 64 + insets.bottom : 0;
  return (
    <ScrollView
      style={{ flex: 1 }}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      contentContainerStyle={[
        s.scroll,
        { paddingBottom: space.xxl + tabBarSpace },
        style,
      ]}
      showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  );
}

/** Screen hero type — serif display, one per screen. */
export function Display({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <Text style={[s.display, { color: t.ink }]}>{children}</Text>;
}

/** Utility screen title — 20px, system sans. */
export function Title({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <Text style={[s.title, { color: t.ink }]}>{children}</Text>;
}

export function Body({ children, soft }: { children: ReactNode; soft?: boolean }) {
  const t = useTheme();
  return <Text style={[s.body, { color: soft ? t.inkSoft : t.ink }]}>{children}</Text>;
}

export function Caption({
  children,
  style,
}: {
  children: ReactNode;
  /** T-168c: optional override (e.g. accent on a re-read changed value). */
  style?: StyleProp<TextStyle>;
}) {
  const t = useTheme();
  return <Text style={[s.caption, { color: t.inkSoft }, style]}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[s.card, { backgroundColor: t.surface, borderColor: t.line }, style]}>{children}</View>
  );
}

export function Btn({
  label,
  onPress,
  variant = "primary",
  disabled,
  loading,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "ghost" | "danger";
  disabled?: boolean;
  loading?: boolean;
}) {
  const t = useTheme();
  const fb = usePressFeedback({ disabled: disabled || loading });
  const bg = variant === "primary" ? t.actionBg : variant === "danger" ? t.bad : "transparent";
  // Dark mode keeps rust for active/selected states only — the primary action
  // is a restrained ink-on-light fill instead of a large accent block.
  const fg =
    variant === "ghost" ? t.ink : variant === "danger" ? t.onAccent : t.onAction;
  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={fb.onPressIn}
      onPressOut={fb.onPressOut}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={[
        s.btn,
        { backgroundColor: bg },
        variant === "primary" && t.isDark && { borderWidth: StyleSheet.hairlineWidth, borderColor: t.line },
        variant === "ghost" && [s.ghost, { borderColor: t.line }],
        fb.style,
      ]}>
      {loading ? (
        <View style={s.btnLoading}>
          <ActivityIndicator color={fg} size="small" />
          <Text style={[s.btnText, { color: fg }]}>{label}</Text>
        </View>
      ) : (
        <Text style={[s.btnText, { color: fg }]}>{label}</Text>
      )}
    </AnimatedPressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const fb = usePressFeedback();
  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={fb.onPressIn}
      onPressOut={fb.onPressOut}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={[
        s.chip,
        { backgroundColor: t.surface, borderColor: t.line },
        selected && { backgroundColor: t.ink, borderColor: t.ink },
        fb.style,
      ]}>
      <Text style={[s.chipText, { color: t.ink }, selected && { color: t.bg }]}>{label}</Text>
    </AnimatedPressable>
  );
}

export function Swatch({
  color,
  label,
  selected,
  onPress,
}: {
  color: string;
  /** TalkBack label (color name) — the hex alone means nothing to a screen reader. */
  label?: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected }}
      style={[
        s.swatch,
        { backgroundColor: color },
        selected && { borderWidth: 3, borderColor: t.accent },
      ]}
    />
  );
}

export function Empty({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  const t = useTheme();
  return (
    <Card style={{ gap: space.m, alignItems: "flex-start" }}>
      <Text style={[s.emptyTitle, { color: t.ink }]}>{title}</Text>
      <Text style={[s.body, { color: t.ink }]}>{body}</Text>
      {action}
    </Card>
  );
}

/** Thin progress bar with an optional caption — capture session progress etc. */
export function Progress({ value, label }: { value: number; label?: string }) {
  const t = useTheme();
  const pct = `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`;
  return (
    <View style={{ gap: space.s }}>
      {label ? <Caption>{label}</Caption> : null}
      <View style={[s.progressTrack, { backgroundColor: t.surfaceAlt }]}>
        <View style={[s.progressFill, { width: pct, backgroundColor: t.accent }]} />
      </View>
    </View>
  );
}

/** Floating "Added ✓" confirmation pill — brief success feedback. */
export function AddedChip({ label }: { label: string }) {
  const t = useTheme();
  return (
    <View style={[s.addedChip, { backgroundColor: t.ink }]}>
      <Text style={[s.addedChipText, { color: t.bg }]}>{label}</Text>
    </View>
  );
}

/** Underlined quiet text link — secondary exits like "View wardrobe". */
export function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="link">
      <Text style={[s.textLink, { color: t.inkSoft }]}>{label}</Text>
    </Pressable>
  );
}

/** Destructive confirmation sheet — one clear question, one clear out. */
export function Confirm({
  visible,
  title,
  body,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const t = useTheme();
  // T-279: one-shot confirm — a rapid double-tap on Delete/Reset/Restore must
  // fire onConfirm once per open (re-armed whenever the modal opens).
  const firedRef = useRef(false);
  useEffect(() => {
    if (visible) firedRef.current = false;
  }, [visible]);
  const confirmOnce = () => {
    if (firedRef.current) return;
    firedRef.current = true;
    onConfirm();
  };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={[s.confirmBackdrop, { backgroundColor: t.overlayStrong }]}>
        <View style={[s.confirmCard, { backgroundColor: t.surface, borderColor: t.line }]}>
          <Text style={[s.emptyTitle, { color: t.ink }]}>{title}</Text>
          <Text style={[s.body, { color: t.inkSoft }]}>{body}</Text>
          <View style={s.confirmActions}>
            <Btn label={cancelLabel} variant="ghost" onPress={onCancel} />
            <Btn label={confirmLabel} variant={danger ? "danger" : "primary"} onPress={confirmOnce} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { padding: space.m, paddingBottom: space.xxl, gap: space.m },
  display: { ...type.display },
  title: { ...type.title },
  body: { ...type.body },
  caption: { ...type.caption },
  card: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: space.m,
  },
  btn: {
    minHeight: 48,
    borderRadius: radius.pill,
    paddingHorizontal: space.l,
    alignItems: "center",
    justifyContent: "center",
  },
  ghost: { borderWidth: StyleSheet.hairlineWidth },
  btnLoading: { flexDirection: "row", alignItems: "center", gap: space.s },
  btnText: { ...type.body, fontWeight: "600" },
  chip: {
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
  },
  chipText: { ...type.caption },
  swatch: { width: 34, height: 34, borderRadius: radius.pill },
  emptyTitle: { ...type.title },
  progressTrack: {
    height: 6,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  progressFill: { height: 6, borderRadius: radius.pill },
  addedChip: {
    alignSelf: "center",
    borderRadius: radius.pill,
    paddingHorizontal: space.l,
    paddingVertical: space.s,
  },
  addedChipText: { ...type.caption, fontWeight: "600" },
  textLink: { ...type.caption, textDecorationLine: "underline" },
  confirmBackdrop: { flex: 1, justifyContent: "center", padding: space.l },
  confirmCard: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: space.l,
    gap: space.m,
  },
  confirmActions: { flexDirection: "row", justifyContent: "flex-end", gap: space.s },
});
