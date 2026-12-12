import Ionicons from "@expo/vector-icons/Ionicons";
import { fonts, minTouchTarget, radius, space, type } from "@harvesttown/ui";
import { useState } from "react";
import { Platform, Pressable, TextInput, View } from "react-native";
import { STAGE_FILTERS, type StageFilter } from "@/lib/lots";
import { useTheme } from "@/lib/theme";
import { AppText } from "./ui";

export function SearchField({
  value,
  onChangeText,
}: {
  value: string;
  onChangeText: (text: string) => void;
}) {
  const { theme } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: space.sm,
        minHeight: minTouchTarget + 8,
        paddingHorizontal: space.lg,
        borderRadius: radius.md,
        // The whole box shows focus, instead of the browser's outline on the input.
        borderWidth: focused ? 2 : 1,
        borderColor: focused ? theme.colors.accent : theme.colors.line,
        backgroundColor: theme.colors.surface,
      }}
    >
      <Ionicons name="search" size={20} color={theme.colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        accessibilityLabel="Search lots"
        placeholder="Search region, variety, process"
        placeholderTextColor={theme.colors.muted}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        clearButtonMode="while-editing"
        style={{
          ...type.bodyLarge,
          flex: 1,
          minHeight: minTouchTarget,
          fontFamily: fonts.regular,
          color: theme.colors.ink,
          ...(Platform.OS === "web" ? { outlineStyle: "solid" as const, outlineWidth: 0 } : null),
        }}
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => onChangeText("")}
          hitSlop={12}
        >
          <Ionicons name="close-circle" size={20} color={theme.colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function StageChips({
  value,
  counts,
  onChange,
}: {
  value: StageFilter;
  counts: Record<StageFilter, number>;
  onChange: (filter: StageFilter) => void;
}) {
  const { theme } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}
    >
      {STAGE_FILTERS.map((filter) => {
        const selected = filter.value === value;
        const count = counts[filter.value];
        return (
          <Pressable
            key={filter.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={`${filter.label}, ${count} ${count === 1 ? "lot" : "lots"}`}
            onPress={() => onChange(filter.value)}
            style={({ pressed }) => ({
              minHeight: minTouchTarget,
              paddingHorizontal: space.lg,
              borderRadius: radius.pill,
              borderWidth: 1,
              borderColor: selected ? theme.colors.accent : theme.colors.line,
              backgroundColor: selected ? theme.colors.accent : "transparent",
              flexDirection: "row",
              alignItems: "center",
              gap: space.sm,
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <AppText
              weight="semibold"
              style={{ color: selected ? theme.colors.accentInk : theme.colors.ink }}
            >
              {filter.label}
            </AppText>
            <AppText
              weight="medium"
              style={{ color: selected ? theme.colors.accentInk : theme.colors.muted }}
            >
              {count}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
