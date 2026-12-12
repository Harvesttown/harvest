import { radius, space } from "@harvesttown/ui";
import { Link } from "expo-router";
import { Pressable, View } from "react-native";
import {
  type CatalogueLot,
  isSoldOut,
  lotMeta,
  lotSubtitle,
  lotTitle,
  reservedShare,
  stageTag,
  type StageTone,
} from "@/lib/lots";
import { useTheme } from "@/lib/theme";
import { AppText, Card } from "./ui";

/** Coloured tag with words, so colour is never the only signal. */
export function StageBadge({ label, tone }: { label: string; tone: StageTone }) {
  const { theme } = useTheme();
  const { colors } = theme;
  const palette: Record<StageTone, { fg: string; bg: string }> = {
    amber: { fg: colors.amber, bg: colors.amberBg },
    sky: { fg: colors.sky, bg: colors.skyBg },
    leaf: { fg: colors.leaf, bg: colors.leafBg },
    muted: { fg: colors.muted, bg: colors.surface2 },
  };
  const { fg, bg } = palette[tone];
  return (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: radius.pill,
        paddingHorizontal: space.md,
        paddingVertical: space.xs,
        alignSelf: "flex-start",
      }}
    >
      <AppText variant="label" weight="semibold" style={{ color: fg }}>
        {label}
      </AppText>
    </View>
  );
}

export function LotCard({ lot }: { lot: CatalogueLot }) {
  const { theme } = useTheme();
  const tag = stageTag(lot);
  const soldOut = isSoldOut(lot);
  const title = lotTitle(lot);
  const meta = lotMeta(lot);

  return (
    <Link href={{ pathname: "/lots/[id]", params: { id: lot.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${title}. ${lotSubtitle(lot)}. ${tag.label}. ${lot.free_bags} of ${lot.total_bags} bags free. ${meta}.`}
        accessibilityHint="Opens the lot to reserve bags"
        style={({ pressed }) => ({ opacity: soldOut ? 0.6 : pressed ? 0.85 : 1 })}
      >
        <Card>
          <View style={{ flexDirection: "row", gap: space.md, alignItems: "flex-start" }}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="title" weight="bold">
                {title}
              </AppText>
              <AppText tone="muted">{lotSubtitle(lot)}</AppText>
            </View>
            <StageBadge {...tag} />
          </View>

          <View
            style={{
              height: 8,
              borderRadius: radius.pill,
              backgroundColor: theme.colors.surface2,
              overflow: "hidden",
            }}
          >
            <View
              style={{
                width: `${reservedShare(lot) * 100}%`,
                height: "100%",
                backgroundColor: theme.colors.accent,
              }}
            />
          </View>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
            <AppText style={{ flex: 1, minWidth: 140 }}>
              <AppText weight="bold">{lot.free_bags}</AppText> of {lot.total_bags} bags free
            </AppText>
            <AppText tone="muted">{meta}</AppText>
          </View>
        </Card>
      </Pressable>
    </Link>
  );
}
