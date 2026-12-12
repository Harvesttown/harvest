import Ionicons from "@expo/vector-icons/Ionicons";
import { radius, space } from "@harvesttown/ui";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ContractCard, HoldCard } from "@/components/contract-card";
import { PageHeader } from "@/components/page-header";
import { AppText, Button, Card, useLargeText } from "@/components/ui";
import { fetchMyCoffee, fixReminder, type Totals } from "@/lib/my-coffee";
import { useTheme } from "@/lib/theme";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: Awaited<ReturnType<typeof fetchMyCoffee>> };

const TILES: { key: keyof Totals; label: string }[] = [
  { key: "on_hold", label: "On hold" },
  { key: "in_transit", label: "In transit" },
  { key: "in_store", label: "In store" },
  { key: "delivered", label: "Delivered" },
];

function TotalTiles({ totals }: { totals: Totals }) {
  const { theme } = useTheme();
  // Two per row with large text, so numbers and labels stay readable.
  const large = useLargeText();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
      {TILES.map(({ key, label }) => (
        <View
          key={key}
          accessible
          accessibilityLabel={`${label}: ${totals[key]} bags`}
          style={{
            flexGrow: 1,
            flexBasis: large ? "45%" : "20%",
            alignItems: "center",
            paddingVertical: space.md,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: theme.colors.line,
            backgroundColor: theme.colors.surface,
          }}
        >
          <AppText variant="title" weight="bold">
            {totals[key]}
          </AppText>
          <AppText variant="caption" tone="muted" style={{ textAlign: "center" }}>
            {label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

function FixBanner({ text, fixId }: { text: string; fixId: string | null }) {
  const { theme } = useTheme();
  const router = useRouter();
  return (
    <View
      accessibilityRole="alert"
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: space.md,
        padding: space.lg,
        borderRadius: radius.lg,
        backgroundColor: theme.colors.amberBg,
      }}
    >
      <Ionicons name="trending-up" size={22} color={theme.colors.amber} />
      <AppText style={{ flex: 1, color: theme.colors.amber }}>{text}</AppText>
      {fixId ? (
        <Button
          label="Fix"
          compact
          onPress={() => router.push({ pathname: "/fix/[id]", params: { id: fixId } })}
        />
      ) : null}
    </View>
  );
}

export default function MyCoffee() {
  const { theme } = useTheme();
  const [state, setState] = useState<State>({ status: "loading" });
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const loaded = useRef(false);

  const load = useCallback(async (mode: "initial" | "quiet" | "refresh") => {
    if (mode === "initial") setState({ status: "loading" });
    if (mode === "refresh") setRefreshing(true);
    try {
      const data = await fetchMyCoffee();
      setState({ status: "ready", data });
      setNow(Date.now());
    } catch {
      setState((current) =>
        mode !== "initial" && current.status === "ready" ? current : { status: "error" },
      );
    } finally {
      if (mode === "refresh") setRefreshing(false);
    }
  }, []);

  // Reload whenever the tab (or a closing fix/release screen) brings it back.
  useFocusEffect(
    useCallback(() => {
      void load(loaded.current ? "quiet" : "initial");
      loaded.current = true;
    }, [load]),
  );

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  let body;
  if (state.status === "loading") {
    body = (
      <View style={{ alignItems: "center", gap: space.md, paddingTop: space.xxl }}>
        <ActivityIndicator color={theme.colors.accent} />
        <AppText tone="muted">Loading your coffee…</AppText>
      </View>
    );
  } else if (state.status === "error") {
    body = (
      <Card>
        <AppText weight="semibold" accessibilityRole="alert">
          Couldn&apos;t load your coffee
        </AppText>
        <AppText tone="muted">Check your connection and try again.</AppText>
        <Button label="Try again" variant="secondary" onPress={() => void load("initial")} />
      </Card>
    );
  } else {
    const { totals, contracts, holds } = state.data;
    const reminder = fixReminder(contracts);
    const empty = contracts.length === 0 && holds.length === 0;
    body = (
      <>
        <TotalTiles totals={totals} />
        {reminder ? <FixBanner {...reminder} /> : null}
        <AppText variant="label" weight="semibold" tone="muted" style={{ letterSpacing: 1 }}>
          CONTRACTS
        </AppText>
        {empty ? (
          <Card>
            <AppText weight="semibold">No coffee yet</AppText>
            <AppText tone="muted">
              Bags you reserve show here, then follow them from Colombia to the warehouse.
            </AppText>
          </Card>
        ) : null}
        {holds.map((hold) => (
          <HoldCard key={hold.id} hold={hold} now={now} />
        ))}
        {contracts.map((contract) => (
          <ContractCard key={contract.id} contract={contract} />
        ))}
      </>
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <ScrollView
        contentContainerStyle={{ padding: space.xl, gap: space.lg }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void load("refresh")}
            tintColor={theme.colors.accent}
            colors={[theme.colors.accent]}
          />
        }
      >
        <PageHeader eyebrow="Your holds and contracts" title="My coffee" />
        {body}
      </ScrollView>
    </SafeAreaView>
  );
}
