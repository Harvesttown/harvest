import { minTouchTarget, radius, space } from "@harvesttown/ui";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { BagCounter } from "@/components/bag-counter";
import { ContractSheet } from "@/components/contract-sheet";
import { Segmented } from "@/components/segmented";
import { AppText, Button, Card, ErrorMessage, TextField } from "@/components/ui";
import { isUnfixed, releaseDates, type ReleaseMethod, requestRelease } from "@/lib/my-coffee";
import { ActionError } from "@/lib/reserving";
import { useTheme } from "@/lib/theme";

export default function ReleaseBags() {
  const { theme } = useTheme();
  const dates = useMemo(() => releaseDates(), []);
  const [bags, setBags] = useState<number | null>(null);
  const [method, setMethod] = useState<ReleaseMethod>("delivery");
  const [date, setDate] = useState(dates[0]!.value);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  return (
    <ContractSheet title="Release bags">
      {(contract, close) => {
        const left = contract.bags_left ?? 0;
        if (contract.stage !== "in_store" || isUnfixed(contract) || left === 0) {
          return (
            <Card>
              <AppText>
                {contract.stage !== "in_store"
                  ? "This coffee isn't in the warehouse yet."
                  : isUnfixed(contract)
                    ? "Fix the price before releasing bags."
                    : "There are no bags left to release on this contract."}
              </AppText>
              <Button label="Back to My coffee" variant="secondary" onPress={close} />
            </Card>
          );
        }
        const count = Math.min(bags ?? left, left);

        async function send() {
          setProblem(null);
          setBusy(true);
          try {
            await requestRelease(contract.id, { bags: count, method, preferredOn: date, note });
            close();
          } catch (error) {
            setProblem(error instanceof ActionError ? error.message : "Something went wrong.");
          } finally {
            setBusy(false);
          }
        }

        return (
          <>
            <Card>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: space.md,
                  flexWrap: "wrap",
                }}
              >
                <AppText style={{ flex: 1, minWidth: 140 }}>
                  Bags · <AppText weight="bold">{left}</AppText> left
                </AppText>
                <BagCounter
                  label="Bags to release"
                  value={count}
                  min={1}
                  max={left}
                  onChange={setBags}
                />
              </View>
            </Card>

            <Segmented
              label="Pickup or delivery"
              options={[
                { value: "delivery", label: "Delivery" },
                { value: "pickup", label: "Pickup" },
              ]}
              value={method}
              onChange={setMethod}
            />

            <View style={{ gap: space.sm }}>
              <AppText variant="label" weight="medium">
                {method === "delivery" ? "Preferred delivery day" : "Preferred pickup day"}
              </AppText>
              <View
                accessibilityRole="radiogroup"
                style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}
              >
                {dates.map((option) => {
                  const selected = option.value === date;
                  return (
                    <Pressable
                      key={option.value}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      accessibilityLabel={option.label}
                      onPress={() => setDate(option.value)}
                      style={{
                        minHeight: minTouchTarget,
                        paddingHorizontal: space.md,
                        justifyContent: "center",
                        borderRadius: radius.pill,
                        borderWidth: 1,
                        borderColor: selected ? theme.colors.accent : theme.colors.line,
                        backgroundColor: selected ? theme.colors.accent : "transparent",
                      }}
                    >
                      <AppText
                        weight="medium"
                        style={{ color: selected ? theme.colors.accentInk : theme.colors.ink }}
                      >
                        {option.label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <TextField
              label="Note (optional)"
              placeholder={
                method === "delivery" ? "e.g. deliver to the back door" : "e.g. our own van"
              }
              value={note}
              onChangeText={setNote}
              maxLength={500}
              multiline
            />
            {problem ? <ErrorMessage>{problem}</ErrorMessage> : null}
            <Button
              label={`Release ${count} ${count === 1 ? "bag" : "bags"}`}
              loading={busy}
              onPress={() => void send()}
            />
            <AppText variant="caption" tone="muted" style={{ textAlign: "center" }}>
              We&apos;ll confirm the day. The bags come off what&apos;s left straight away.
            </AppText>
          </>
        );
      }}
    </ContractSheet>
  );
}
