/**
 * T-284 — gentle update banner on Today. Appears only when a newer published
 * build exists (or from the Diagnostics preview). Update = download with
 * progress + Android installer; Later = dismiss for this session. No silent
 * auto-update.
 */
import { View } from "react-native";
import { space } from "@styleme/design";
import { Btn, Caption, Card, Progress, TextLink, Title } from "@/components/ui";
import { useTheme } from "@/lib/theme";
import {
  dismissUpdate,
  downloadAndInstall,
  openInstallSettings,
  useUpdateState,
} from "@/lib/update";

export function UpdateBanner() {
  const t = useTheme();
  const state = useUpdateState();
  if (state.kind === "idle" || state.kind === "none") return null;
  const { info } = state;
  return (
    <Card style={{ gap: space.s, borderColor: t.accent }}>
      <Title>New version ready</Title>
      <Caption>{info.summary}</Caption>
      {info.preview && <Caption>Preview only — this is a test banner.</Caption>}
      {state.kind === "downloading" && (
        <Progress
          value={state.progress}
          label={
            state.progress > 0
              ? `Downloading… ${Math.round(state.progress * 100)}%`
              : "Downloading…"
          }
        />
      )}
      {state.kind === "installing" && <Caption>Opening the installer…</Caption>}
      {state.kind === "error" && (
        <>
          <Caption>{state.message}</Caption>
          {state.settings && (
            <TextLink label="Open install settings" onPress={() => void openInstallSettings()} />
          )}
        </>
      )}
      {state.kind === "downloading" && (
        <Btn label="Later" variant="ghost" onPress={() => void dismissUpdate()} />
      )}
      {(state.kind === "available" || state.kind === "error") && (
        <View style={{ gap: space.s }}>
          <Btn
            label={state.kind === "error" ? "Try again" : "Update"}
            disabled={info.preview}
            onPress={() => void downloadAndInstall(info)}
          />
          <Btn label="Later" variant="ghost" onPress={() => void dismissUpdate()} />
        </View>
      )}
    </Card>
  );
}
