import Ionicons from "@expo/vector-icons/Ionicons";
import { radius, space, type ThemeName, themes } from "@harvesttown/ui";
import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import { AppText, Button, Card, IconButton, Screen } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";

const THEME_LABELS: Record<ThemeName, string> = {
  harvest: "Harvest",
  midnight: "Midnight",
};

export default function Account() {
  const router = useRouter();
  const { roaster, session, signOut } = useAuth();
  const { theme, setThemeName } = useTheme();

  return (
    <Screen edges={["top", "bottom"]}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <AppText variant="heading" weight="bold" accessibilityRole="header">
          Account
        </AppText>
        <IconButton icon="close" label="Close" onPress={() => router.back()} />
      </View>

      <Card>
        <AppText variant="label" tone="muted">
          Business
        </AppText>
        <AppText variant="bodyLarge" weight="semibold">
          {roaster?.businessName}
        </AppText>
        <AppText variant="label" tone="muted">
          Logged in as
        </AppText>
        <AppText>{session?.user.email}</AppText>
      </Card>

      <Card>
        <AppText weight="semibold">Theme</AppText>
        <View accessibilityRole="radiogroup" style={{ flexDirection: "row", gap: space.md }}>
          {(Object.keys(themes) as ThemeName[]).map((name) => {
            const option = themes[name];
            const selected = theme.name === name;
            return (
              <Pressable
                key={name}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${THEME_LABELS[name]} theme`}
                onPress={() => setThemeName(name)}
                style={{
                  flex: 1,
                  minHeight: 56,
                  borderRadius: radius.md,
                  borderWidth: selected ? 2 : 1,
                  borderColor: selected ? theme.colors.accent : theme.colors.line,
                  backgroundColor: option.colors.bg,
                  padding: space.md,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: space.sm,
                }}
              >
                <View
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    backgroundColor: option.colors.surface2,
                    borderWidth: 4,
                    borderColor: option.colors.accent,
                  }}
                />
                <AppText weight="medium" style={{ color: option.colors.ink, flex: 1 }}>
                  {THEME_LABELS[name]}
                </AppText>
                {selected ? (
                  <Ionicons name="checkmark" size={20} color={option.colors.accent} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Button label="Log out" variant="secondary" onPress={() => void signOut()} />
    </Screen>
  );
}
