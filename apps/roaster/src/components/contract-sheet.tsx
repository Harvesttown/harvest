import { space } from "@harvesttown/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import { type ReactNode, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { type Contract, contractPriceLine, contractTitle, fetchContract } from "@/lib/my-coffee";
import { useTheme } from "@/lib/theme";
import { AppText, Button, Card, IconButton } from "./ui";

/**
 * A pop-up screen about one contract (fix price, release bags): loads the
 * contract, shows its name, and renders `children` with it.
 */
export function ContractSheet({
  title,
  children,
}: {
  title: string;
  children: (contract: Contract, close: () => void) => ReactNode;
}) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { theme } = useTheme();
  const [contract, setContract] = useState<Contract | null | "loading" | "error">("loading");

  useEffect(() => {
    let active = true;
    fetchContract(id).then(
      (found) => active && setContract(found),
      () => active && setContract("error"),
    );
    return () => {
      active = false;
    };
  }, [id]);

  const close = () => (router.canGoBack() ? router.back() : router.replace("/my-coffee"));

  return (
    <SafeAreaView edges={["top", "bottom"]} style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <ScrollView
        contentContainerStyle={{ padding: space.xl, gap: space.lg }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
          <AppText variant="heading" weight="bold" accessibilityRole="header" style={{ flex: 1 }}>
            {title}
          </AppText>
          <IconButton icon="close" label="Close" onPress={close} />
        </View>
        {contract === "loading" ? (
          <ActivityIndicator color={theme.colors.accent} />
        ) : contract === "error" || contract === null ? (
          <Card>
            <AppText weight="semibold">
              {contract === null ? "This contract can't be found" : "Couldn't load this contract"}
            </AppText>
            <Button label="Back to My coffee" variant="secondary" onPress={close} />
          </Card>
        ) : (
          <>
            <View style={{ gap: space.xs }}>
              <AppText variant="title" weight="bold">
                {contractTitle(contract)}
              </AppText>
              <AppText tone="muted">
                Lot {contract.lot_code} · {contractPriceLine(contract)}
              </AppText>
            </View>
            {children(contract, close)}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
