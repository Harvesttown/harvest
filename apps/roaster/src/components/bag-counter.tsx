import Ionicons from "@expo/vector-icons/Ionicons";
import { fonts, minTouchTarget, radius, space } from "@harvesttown/ui";
import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { useTheme } from "@/lib/theme";

function RoundButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: "remove" | "add";
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: minTouchTarget + 4,
        height: minTouchTarget + 4,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: theme.colors.line,
        alignItems: "center",
        justifyContent: "center",
        opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
      })}
    >
      <Ionicons name={icon} size={24} color={theme.colors.ink} />
    </Pressable>
  );
}

/** − 10 + : buttons for small changes, and the number can be typed. */
export function BagCounter({
  value,
  min,
  max,
  onChange,
  label = "Bags to reserve",
}: {
  label?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const { theme } = useTheme();
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  function commit() {
    if (draft !== null) {
      const typed = Number.parseInt(draft, 10);
      onChange(Number.isNaN(typed) ? value : clamp(typed));
      setDraft(null);
    }
  }

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
      <RoundButton
        icon="remove"
        label="One bag fewer"
        disabled={value <= min}
        onPress={() => onChange(clamp(value - 1))}
      />
      <TextInput
        accessibilityLabel={label}
        value={draft ?? String(value)}
        onChangeText={(text) => setDraft(text.replace(/[^0-9]/g, ""))}
        onBlur={commit}
        onSubmitEditing={commit}
        keyboardType="number-pad"
        returnKeyType="done"
        selectTextOnFocus
        maxLength={4}
        style={{
          width: 64,
          minHeight: minTouchTarget,
          textAlign: "center",
          fontFamily: fonts.bold,
          fontSize: 26,
          color: theme.colors.ink,
        }}
      />
      <RoundButton
        icon="add"
        label="One bag more"
        disabled={value >= max}
        onPress={() => onChange(clamp(value + 1))}
      />
    </View>
  );
}
