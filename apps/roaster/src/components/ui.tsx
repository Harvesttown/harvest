import Ionicons from "@expo/vector-icons/Ionicons";
import { fonts, minTouchTarget, radius, space, type } from "@harvesttown/ui";
import type { ComponentProps, ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  type TextProps,
  TextInput,
  type TextInputProps,
  useWindowDimensions,
  View,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/lib/theme";

// Building blocks for every screen, in the mockups' style. Sizes come from
// @harvesttown/ui; colours from the chosen theme.

type Variant = keyof typeof type;
type Weight = keyof typeof fonts;

export function AppText({
  variant = "body",
  weight = "regular",
  tone = "ink",
  style,
  ...props
}: TextProps & {
  variant?: Variant;
  weight?: Weight;
  tone?: "ink" | "muted" | "danger" | "accent";
}) {
  const { theme } = useTheme();
  return (
    <Text
      {...props}
      style={[type[variant], { fontFamily: fonts[weight], color: theme.colors[tone] }, style]}
    />
  );
}

/** A full screen with the theme background and safe-area padding. */
export function Screen({
  children,
  scroll = true,
  edges = ["top"],
}: {
  children: ReactNode;
  scroll?: boolean;
  edges?: ("top" | "bottom")[];
}) {
  const { theme } = useTheme();
  const content: ViewStyle = { padding: space.xl, gap: space.lg, flexGrow: 1 };
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      {scroll ? (
        <ScrollView contentContainerStyle={content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={content}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const { theme } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.line,
          borderWidth: 1,
          borderRadius: radius.lg,
          padding: space.lg,
          gap: space.md,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  compact = false,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
  loading?: boolean;
  disabled?: boolean;
  /** Smaller text and padding, for two buttons side by side on narrow phones. */
  compact?: boolean;
}) {
  const { theme } = useTheme();
  const primary = variant === "primary";
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: minTouchTarget + 8,
        borderRadius: radius.pill,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: compact ? space.sm : space.lg,
        backgroundColor: primary ? theme.colors.accent : "transparent",
        borderWidth: primary ? 0 : 1.5,
        borderColor: theme.colors.accent,
        opacity: inactive ? 0.6 : pressed ? 0.85 : 1,
      })}
    >
      {loading ? (
        <ActivityIndicator color={primary ? theme.colors.accentInk : theme.colors.accent} />
      ) : (
        <AppText
          variant={compact ? "body" : "bodyLarge"}
          weight="semibold"
          style={{
            color: primary ? theme.colors.accentInk : theme.colors.accent,
            textAlign: "center",
          }}
        >
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

/** Round icon button, like the bell in the mockups. */
export function IconButton({
  icon,
  label,
  onPress,
}: {
  icon: ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        width: minTouchTarget + 4,
        height: minTouchTarget + 4,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: theme.colors.line,
        backgroundColor: theme.colors.surface,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Ionicons name={icon} size={22} color={theme.colors.ink} />
    </Pressable>
  );
}

export function TextField({
  label,
  error,
  ...props
}: TextInputProps & { label: string; error?: string }) {
  const { theme } = useTheme();
  return (
    <View style={{ gap: space.xs }}>
      <AppText variant="label" weight="medium">
        {label}
      </AppText>
      <TextInput
        {...props}
        accessibilityLabel={label}
        placeholderTextColor={theme.colors.muted}
        style={{
          ...type.bodyLarge,
          fontFamily: fonts.regular,
          minHeight: minTouchTarget + 4,
          paddingHorizontal: space.lg,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: error ? theme.colors.danger : theme.colors.line,
          backgroundColor: theme.colors.surface,
          color: theme.colors.ink,
        }}
      />
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

/** A red message box for errors that aren't about one field. */
export function ErrorMessage({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      style={{ backgroundColor: theme.colors.dangerBg, borderRadius: radius.md, padding: space.md }}
    >
      <AppText tone="danger">{children}</AppText>
    </View>
  );
}

/** True when the phone's text size is set well above normal (accessibility sizes). */
export function useLargeText() {
  return useWindowDimensions().fontScale >= 1.3;
}
