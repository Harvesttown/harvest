import Ionicons from "@expo/vector-icons/Ionicons";
import { radius, space } from "@harvesttown/ui";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BagCounter } from "@/components/bag-counter";
import { Journey } from "@/components/journey";
import { StageBadge } from "@/components/lot-card";
import { Segmented } from "@/components/segmented";
import {
  AppText,
  Button,
  Card,
  ErrorMessage,
  IconButton,
  TextField,
  useLargeText,
} from "@/components/ui";
import { useAuth } from "@/lib/auth";
import {
  aud,
  bagLimits,
  type CatalogueLot,
  differentialLabel,
  fetchLot,
  journeySteps,
  lotDetailLine,
  lotTitle,
  type PricingType,
  pricingOptions,
  stageTag,
} from "@/lib/lots";
import {
  ActionError,
  cancelHold,
  fetchMyActivity,
  type Hold,
  holdTimeLeft,
  holdUntil,
  requestSample,
  reserveBags,
  type SampleRequest,
} from "@/lib/reserving";
import { useTheme } from "@/lib/theme";

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "missing" }
  | { status: "ready"; lot: CatalogueLot; holds: Hold[]; sample: SampleRequest | null };

const PRICING_LABELS: Record<PricingType, string> = {
  fixed: "Fixed price",
  differential: "C + differential",
};

function messageOf(error: unknown) {
  return error instanceof ActionError ? error.message : "Something went wrong. Please try again.";
}

/** Re-renders every 30 seconds so hold countdowns stay current. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export default function LotPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { roaster } = useAuth();
  const { theme } = useTheme();
  const now = useNow();
  // With large text the two bottom buttons stack, reserve on top.
  const largeText = useLargeText();

  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [pricing, setPricing] = useState<PricingType>("fixed");
  const [bags, setBags] = useState(1);
  const [busy, setBusy] = useState<"reserve" | "sample" | "cancel" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [justHeld, setJustHeld] = useState<string | null>(null);
  const [samplePanel, setSamplePanel] = useState(false);
  const [sampleNote, setSampleNote] = useState("");
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);
  const firstLoad = useRef(true);

  const load = useCallback(
    async (quiet = false) => {
      if (!quiet) setState({ status: "loading" });
      try {
        const [lot, activity] = await Promise.all([fetchLot(id), fetchMyActivity(id)]);
        if (!lot) {
          setState({ status: "missing" });
          return;
        }
        setState({ status: "ready", lot, ...activity });
        const options = pricingOptions(lot);
        setPricing((current) => (options.includes(current) ? current : (options[0] ?? "fixed")));
        const { min, max } = bagLimits(lot);
        setBags((current) => (firstLoad.current ? min : Math.min(max, Math.max(min, current))));
        firstLoad.current = false;
      } catch {
        if (!quiet) setState({ status: "error" });
      }
    },
    [id],
  );

  useFocusEffect(
    useCallback(() => {
      void load(!firstLoad.current);
    }, [load]),
  );

  async function reserve() {
    setProblem(null);
    setJustHeld(null);
    setBusy("reserve");
    try {
      const hold = await reserveBags(id, bags, pricing);
      setJustHeld(hold.id);
      await load(true);
    } catch (error) {
      setProblem(messageOf(error));
      if (error instanceof ActionError && error.stockChanged) await load(true);
    } finally {
      setBusy(null);
    }
  }

  async function cancel(holdId: string) {
    setProblem(null);
    setBusy("cancel");
    try {
      await cancelHold(holdId);
      setConfirmCancel(null);
      if (justHeld === holdId) setJustHeld(null);
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      await load(true);
      setBusy(null);
    }
  }

  async function sendSampleRequest() {
    setProblem(null);
    setBusy("sample");
    try {
      await requestSample(id, sampleNote);
      setSamplePanel(false);
      setSampleNote("");
      await load(true);
    } catch (error) {
      setProblem(messageOf(error));
      if (error instanceof ActionError && error.stockChanged) await load(true);
    } finally {
      setBusy(null);
    }
  }

  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const header = (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
      <IconButton icon="chevron-back" label="Back to lots" onPress={back} />
      <AppText tone="muted">{state.status === "ready" ? `Lot ${state.lot.code}` : "Lot"}</AppText>
    </View>
  );

  if (state.status !== "ready") {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }}>
        <View style={{ padding: space.xl, gap: space.xl }}>
          {header}
          {state.status === "loading" ? (
            <View style={{ alignItems: "center", gap: space.md, paddingTop: space.xxl }}>
              <ActivityIndicator color={theme.colors.accent} />
              <AppText tone="muted">Loading lot…</AppText>
            </View>
          ) : state.status === "missing" ? (
            <Card>
              <AppText weight="semibold">This lot isn&apos;t on offer any more</AppText>
              <AppText tone="muted">It may have been sold or taken off the list.</AppText>
              <Button label="Back to lots" variant="secondary" onPress={back} />
            </Card>
          ) : (
            <Card>
              <AppText weight="semibold" accessibilityRole="alert">
                Couldn&apos;t load this lot
              </AppText>
              <AppText tone="muted">Check your connection and try again.</AppText>
              <Button label="Try again" variant="secondary" onPress={() => void load()} />
            </Card>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const { lot, holds, sample } = state;
  const options = pricingOptions(lot);
  const { min, max } = bagLimits(lot);
  const soldOut = max === 0;
  const holdHours = roaster?.holdHours ?? 48;
  const kg = bags * Number(lot.bag_weight_kg);

  return (
    <SafeAreaView edges={["top", "bottom"]} style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <ScrollView
        contentContainerStyle={{ padding: space.xl, gap: space.lg }}
        keyboardShouldPersistTaps="handled"
      >
        {header}

        <View style={{ gap: space.xs }}>
          <AppText variant="heading" weight="bold" accessibilityRole="header">
            {lotTitle(lot)}
          </AppText>
          <AppText tone="muted">{lotDetailLine(lot)}</AppText>
          {lot.tasting_notes ? <AppText>{lot.tasting_notes}</AppText> : null}
          <View style={{ paddingTop: space.sm }}>
            <StageBadge {...stageTag(lot)} />
          </View>
        </View>

        {/* Farm photos arrive with week 3's photos and documents. */}
        <View
          accessible
          accessibilityLabel="Farm photo coming soon"
          style={{
            height: 120,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderStyle: "dashed",
            borderColor: theme.colors.line,
            alignItems: "center",
            justifyContent: "center",
            gap: space.xs,
          }}
        >
          <Ionicons name="image-outline" size={28} color={theme.colors.muted} />
          <AppText variant="caption" tone="muted">
            Farm photos coming soon
          </AppText>
        </View>

        <Card>
          <AppText variant="label" weight="semibold" tone="muted" style={{ letterSpacing: 1 }}>
            JOURNEY
          </AppText>
          <Journey steps={journeySteps(lot)} />
        </Card>

        {holds.map((hold) => {
          const left = holdTimeLeft(hold.expires_at, now);
          const asking = confirmCancel === hold.id;
          return (
            <Card key={hold.id} style={{ borderColor: theme.colors.accent }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
                <Ionicons name="time-outline" size={20} color={theme.colors.accent} />
                <AppText weight="semibold" style={{ flex: 1 }} accessibilityRole="header">
                  {justHeld === hold.id ? "Reserved: " : ""}
                  {hold.bags} {hold.bags === 1 ? "bag" : "bags"} held for you
                </AppText>
              </View>
              <AppText>
                Until {holdUntil(hold.expires_at)}
                {left ? <AppText tone="muted">{` · ${left}`}</AppText> : null}
              </AppText>
              <AppText tone="muted">
                {hold.pricing_type === "fixed" && hold.price_aud_per_kg !== null
                  ? `${aud(Number(hold.price_aud_per_kg))}/kg, locked. `
                  : hold.differential_usc_per_lb !== null
                    ? `${differentialLabel(hold.differential_usc_per_lb)}. `
                    : ""}
                We&apos;ll confirm your contract before the hold ends.
              </AppText>
              {asking ? (
                <View style={{ gap: space.sm }}>
                  <AppText weight="medium">
                    Cancel this hold? The bags go back on offer to everyone.
                  </AppText>
                  <View style={{ flexDirection: "row", gap: space.sm }}>
                    <View style={{ flex: 1 }}>
                      <Button
                        label="Keep it"
                        variant="secondary"
                        onPress={() => setConfirmCancel(null)}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Button
                        label="Yes, cancel"
                        loading={busy === "cancel"}
                        onPress={() => void cancel(hold.id)}
                      />
                    </View>
                  </View>
                </View>
              ) : (
                <Button
                  label="Cancel hold"
                  variant="secondary"
                  onPress={() => setConfirmCancel(hold.id)}
                />
              )}
            </Card>
          );
        })}

        {problem ? <ErrorMessage>{problem}</ErrorMessage> : null}

        <Card>
          {options.length > 1 ? (
            <Segmented
              label="Pricing"
              options={options.map((value) => ({ value, label: PRICING_LABELS[value] }))}
              value={pricing}
              onChange={setPricing}
            />
          ) : null}

          {pricing === "fixed" && lot.price_aud_per_kg !== null ? (
            <View style={{ flexDirection: "row", alignItems: "baseline", flexWrap: "wrap" }}>
              <AppText variant="heading" weight="bold" style={{ flex: 1 }}>
                {aud(Number(lot.price_aud_per_kg))}/kg
              </AppText>
              <AppText tone="muted">Locked today</AppText>
            </View>
          ) : lot.differential_usc_per_lb !== null ? (
            <View style={{ gap: space.xs }}>
              <View style={{ flexDirection: "row", alignItems: "baseline", flexWrap: "wrap" }}>
                <AppText variant="heading" weight="bold" style={{ flex: 1 }}>
                  {differentialLabel(lot.differential_usc_per_lb)}
                </AppText>
                <AppText tone="muted">Fix it later</AppText>
              </View>
              <AppText tone="muted">
                Follows the coffee C market. You fix the price before the coffee is released.
              </AppText>
            </View>
          ) : (
            <AppText tone="muted">Price on request.</AppText>
          )}

          {soldOut ? (
            <AppText weight="semibold">Sold out</AppText>
          ) : (
            <>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: space.md,
                  flexWrap: "wrap",
                }}
              >
                <AppText style={{ flex: 1, minWidth: 150 }}>
                  Bags ({Number(lot.bag_weight_kg)} kg) ·{" "}
                  <AppText weight="bold">{lot.free_bags}</AppText> free
                </AppText>
                <BagCounter value={bags} min={min} max={max} onChange={setBags} />
              </View>
              {lot.free_bags < lot.min_bags ? (
                <AppText variant="caption" tone="muted">
                  Only {lot.free_bags} left, under the usual minimum, so they go together.
                </AppText>
              ) : lot.min_bags > 1 ? (
                <AppText variant="caption" tone="muted">
                  Minimum order {lot.min_bags} bags.
                </AppText>
              ) : null}
              <AppText tone="muted">
                {kg.toLocaleString("en-AU")} kg
                {pricing === "fixed" && lot.price_aud_per_kg !== null
                  ? ` · ${aud(kg * Number(lot.price_aud_per_kg))} before GST`
                  : ""}
              </AppText>
            </>
          )}
        </Card>

        {samplePanel ? (
          <Card>
            <AppText weight="semibold">Request a sample</AppText>
            <TextField
              label="Note (optional)"
              placeholder="e.g. send to our Hindmarsh roastery"
              value={sampleNote}
              onChangeText={setSampleNote}
              maxLength={500}
              multiline
            />
            <View style={{ flexDirection: "row", gap: space.sm }}>
              <View style={{ flex: 1 }}>
                <Button label="Not now" variant="secondary" onPress={() => setSamplePanel(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  label="Send request"
                  loading={busy === "sample"}
                  onPress={() => void sendSampleRequest()}
                />
              </View>
            </View>
          </Card>
        ) : null}
      </ScrollView>

      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: theme.colors.line,
          backgroundColor: theme.colors.bg,
          paddingHorizontal: space.xl,
          paddingTop: space.lg,
          paddingBottom: space.sm,
          gap: space.sm,
        }}
      >
        <View style={{ flexDirection: largeText ? "column-reverse" : "row", gap: space.md }}>
          <View style={{ flex: largeText ? undefined : 1 }}>
            <Button
              label={sample ? "Sample requested" : "Request sample"}
              variant="secondary"
              compact
              disabled={!!sample || samplePanel}
              onPress={() => setSamplePanel(true)}
            />
          </View>
          <View style={{ flex: largeText ? undefined : 1 }}>
            <Button
              label={soldOut ? "Sold out" : `Reserve ${bags} ${bags === 1 ? "bag" : "bags"}`}
              compact
              disabled={soldOut || options.length === 0}
              loading={busy === "reserve"}
              onPress={() => void reserve()}
            />
          </View>
        </View>
        <AppText variant="caption" tone="muted" style={{ textAlign: "center" }}>
          Held for {holdHours} hours while we confirm your contract
        </AppText>
      </View>
    </SafeAreaView>
  );
}
