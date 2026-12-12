import { minTouchTarget, radius, space } from "@harvesttown/ui";
import { Pressable, View } from "react-native";
import { useTheme } from "@/lib/theme";
import { AppText } from "./ui";

/** Two or more side-by-side choices, like "Fixed price | C + differential". */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { theme } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{
        flexDirection: "row",
        padding: space.xs,
        gap: space.xs,
        borderRadius: radius.md,
        backgroundColor: theme.colors.surface2,
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={{
              flex: 1,
              minHeight: minTouchTarget,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: radius.sm,
              backgroundColor: selected ? theme.colors.line : "transparent",
            }}
          >
            <AppText weight="semibold">{option.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
