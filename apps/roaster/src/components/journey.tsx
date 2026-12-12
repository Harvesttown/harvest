import { space } from "@harvesttown/ui";
import { View } from "react-native";
import type { JourneyStep } from "@/lib/lots";
import { useTheme } from "@/lib/theme";
import { AppText } from "./ui";

const STATE_WORDS = { done: "done", current: "current stage", upcoming: "to come" } as const;

/** Farm-to-warehouse timeline: filled dots done, ringed dot current. */
export function Journey({ steps }: { steps: JourneyStep[] }) {
  const { theme } = useTheme();
  return (
    <View style={{ gap: space.md }} accessibilityRole="list">
      {steps.map((step) => (
        <View
          key={step.label}
          accessible
          accessibilityLabel={`${step.label}, ${STATE_WORDS[step.state]}${step.when ? `, ${step.when}` : ""}`}
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            columnGap: space.md,
            rowGap: space.xs,
            minHeight: 28,
          }}
        >
          <View
            style={{
              width: 22,
              height: 22,
              borderRadius: 11,
              backgroundColor: step.state === "done" ? theme.colors.accent : "transparent",
              borderWidth: step.state === "done" ? 0 : 2,
              borderColor: step.state === "current" ? theme.colors.accent : theme.colors.line,
            }}
          />
          <AppText
            style={{ flex: 1, minWidth: 120 }}
            weight={step.state === "current" ? "semibold" : "regular"}
            tone={step.state === "upcoming" ? "muted" : "ink"}
          >
            {step.label}
          </AppText>
          <AppText tone="muted">{step.when}</AppText>
        </View>
      ))}
    </View>
  );
}
