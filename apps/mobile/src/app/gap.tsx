import { useCallback, useState } from "react";
import { ActivityIndicator } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import type { Garment } from "@styleme/schema";
import { gapAnalysis, type WardrobeGap } from "@styleme/engine";
import { space } from "@styleme/design";
import { Body, Btn, Caption, Card, Empty, Screen, Scroll, Title } from "@/components/ui";
import { listGarments } from "@/lib/db";
import { useTheme } from "@/lib/theme";
import { useToneProfile, voice } from "@/lib/tone";
import { depthRead, unlockPhrase } from "@/lib/wardrobe-depth";

/** Text-only "what to add next". No commerce, no network, no photos. */
export default function GapScreen() {
  const router = useRouter();
  const t = useTheme();
  const tone = useToneProfile();
  const [gaps, setGaps] = useState<WardrobeGap[]>([]);
  const [pieces, setPieces] = useState<Garment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // T-197: a local DB read failure must never look like a balanced wardrobe.
  const reload = useCallback(() => {
    setLoading(true);
    setError(false);
    return listGarments()
      .then((wardrobe) => {
        setPieces(wardrobe);
        setGaps(gapAnalysis(wardrobe));
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const unlock = unlockPhrase(depthRead(pieces, null));
  // T-127: count what the analysis actually reads — gapAnalysis and
  // depthRead both skip retired pieces, so the caption must too.
  const activeCount = pieces.filter((g) => g.status !== "retired").length;
  const retiredCount = pieces.length - activeCount;

  return (
    <Screen>
      <Scroll>
        <Caption>{voice("gap_suggestion", tone, "gap")}</Caption>
        <Title>What to add next</Title>
        <Caption>
          Built from {activeCount} piece{activeCount === 1 ? "" : "s"}
          {retiredCount > 0 ? ` · ${retiredCount} retired` : ""}. Text only — no shop links.
        </Caption>

        {loading ? (
          <Card style={{ alignItems: "center" }}>
            <ActivityIndicator color={t.accent} />
          </Card>
        ) : error ? (
          <Empty
            title="Couldn't load your wardrobe."
            body="Your pieces are safe on this phone — the list just failed to load. Try again."
            action={<Btn label="Try again" onPress={() => void reload()} />}
          />
        ) : gaps.length === 0 ? (
          <Empty
            title="Nothing obvious."
            body="Your wardrobe is balanced for the basics. Add pieces you actually love, not more of the same."
            action={<Btn label="Back to wardrobe" onPress={() => router.back()} />}
          />
        ) : (
          <>
            {/* T-114: one stylist across surfaces — the wardrobe meter's
                unlock line leads, the gap cards stay as supporting detail. */}
            {unlock ? (
              <Card style={{ gap: space.xs, borderColor: t.accent }}>
                <Caption>Your next unlock</Caption>
                <Body>{unlock}</Body>
              </Card>
            ) : null}
            {gaps.map((gap, i) => (
              <Card
                key={gap.id}
                style={{
                  gap: space.xs,
                  borderColor: i === 0 ? t.accent : t.line,
                }}>
                <Caption>{i === 0 ? "Top pick" : "Next up"}</Caption>
                <Title>{gap.title}</Title>
                <Body soft>{gap.why}</Body>
              </Card>
            ))}
            <Btn label="Back to wardrobe" variant="ghost" onPress={() => router.back()} />
          </>
        )}
      </Scroll>
    </Screen>
  );
}
