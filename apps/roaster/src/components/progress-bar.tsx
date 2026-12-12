import { radius } from "@harvesttown/ui";
import { View } from "react-native";
import { useTheme } from "@/lib/theme";

/** Thin bar; `share` is 0 to 1. Decorative: the numbers are always in text nearby. */
export function ProgressBar({ share }: { share: number }) {
  const { theme } = useTheme();
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{
        height: 8,
        borderRadius: radius.pill,
        backgroundColor: theme.colors.surface2,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          width: `${Math.min(1, Math.max(0, share)) * 100}%`,
          height: "100%",
          backgroundColor: theme.colors.accent,
        }}
      />
    </View>
  );
}
