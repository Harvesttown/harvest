import Ionicons from "@expo/vector-icons/Ionicons";
import { fonts } from "@harvesttown/ui";
import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { type ColorValue, Platform } from "react-native";
import { useTheme } from "@/lib/theme";

type IconName = ComponentProps<typeof Ionicons>["name"];

function tabIcon(name: IconName) {
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return (
      <Ionicons name={name} color={typeof color === "string" ? color : undefined} size={size} />
    );
  }
  return TabIcon;
}

export default function TabsLayout() {
  const { theme } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.colors.bg },
        tabBarActiveTintColor: theme.colors.accent,
        tabBarInactiveTintColor: theme.colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.line,
          // Browsers have no bottom safe area, so give the labels room.
          ...(Platform.OS === "web" ? { height: 64, paddingBottom: 8 } : null),
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Lots", tabBarIcon: tabIcon("grid-outline") }} />
      <Tabs.Screen
        name="my-coffee"
        options={{ title: "My coffee", tabBarIcon: tabIcon("cafe-outline") }}
      />
      <Tabs.Screen
        name="documents"
        options={{ title: "Documents", tabBarIcon: tabIcon("document-text-outline") }}
      />
    </Tabs>
  );
}
