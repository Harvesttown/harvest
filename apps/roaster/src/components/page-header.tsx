import { space } from "@harvesttown/ui";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { AppText, IconButton } from "./ui";

/** Small line above, big title below, account button on the right (as in the mockups). */
export function PageHeader({ eyebrow, title }: { eyebrow: string; title: string }) {
  const router = useRouter();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
      <View style={{ flex: 1, gap: space.xs }}>
        <AppText tone="muted">{eyebrow}</AppText>
        <AppText variant="heading" weight="bold" accessibilityRole="header">
          {title}
        </AppText>
      </View>
      <IconButton icon="person-outline" label="Account" onPress={() => router.push("/account")} />
    </View>
  );
}
