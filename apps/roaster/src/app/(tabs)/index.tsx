import { space } from "@harvesttown/ui";
import { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SearchField, StageChips } from "@/components/catalogue-controls";
import { LotCard } from "@/components/lot-card";
import { PageHeader } from "@/components/page-header";
import { AppText, Button, Card } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { filterByStage, searchLots, type StageFilter, stageCounts } from "@/lib/lots";
import { useTheme } from "@/lib/theme";
import { useCatalogue } from "@/lib/use-catalogue";

function greeting(hour = new Date().getHours()) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function Lots() {
  const { roaster } = useAuth();
  const { theme } = useTheme();
  const { state, refreshing, refresh, retry } = useCatalogue();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StageFilter>("all");

  const allLots = useMemo(() => (state.status === "ready" ? state.lots : []), [state]);
  const searched = useMemo(() => searchLots(allLots, query), [allLots, query]);
  const counts = useMemo(() => stageCounts(searched), [searched]);
  const shown = useMemo(() => filterByStage(searched, filter), [searched, filter]);

  const header = (
    <View style={{ gap: space.lg, paddingBottom: space.lg }}>
      <PageHeader
        eyebrow={`${greeting()}, ${roaster?.businessName ?? ""}`}
        title="Available lots"
      />
      <SearchField value={query} onChangeText={setQuery} />
      <StageChips value={filter} counts={counts} onChange={setFilter} />
    </View>
  );

  let empty;
  if (state.status === "loading") {
    empty = (
      <View style={{ paddingVertical: space.xxl, alignItems: "center", gap: space.md }}>
        <ActivityIndicator color={theme.colors.accent} />
        <AppText tone="muted">Loading lots…</AppText>
      </View>
    );
  } else if (state.status === "error") {
    empty = (
      <Card>
        <AppText weight="semibold" accessibilityRole="alert">
          Couldn&apos;t load the lots
        </AppText>
        <AppText tone="muted">Check your connection and try again.</AppText>
        <Button label="Try again" variant="secondary" onPress={retry} />
      </Card>
    );
  } else if (allLots.length === 0) {
    empty = (
      <Card>
        <AppText weight="semibold">No lots on offer right now</AppText>
        <AppText tone="muted">
          New harvests are added here as they&apos;re bought. Check back soon.
        </AppText>
      </Card>
    );
  } else {
    empty = (
      <Card>
        <AppText weight="semibold">No lots match</AppText>
        <AppText tone="muted">Try another word, or show every lot.</AppText>
        <Button
          label="Show all lots"
          variant="secondary"
          onPress={() => {
            setQuery("");
            setFilter("all");
          }}
        />
      </Card>
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <FlatList
        data={shown}
        keyExtractor={(lot) => lot.id}
        renderItem={({ item }) => <LotCard lot={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ItemSeparatorComponent={() => <View style={{ height: space.lg }} />}
        contentContainerStyle={{ padding: space.xl, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={theme.colors.accent}
            colors={[theme.colors.accent]}
          />
        }
      />
    </SafeAreaView>
  );
}
