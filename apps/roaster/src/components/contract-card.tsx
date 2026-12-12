import { space } from "@harvesttown/ui";
import { Link, useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import { lotTitle } from "@/lib/lots";
import {
  type Contract,
  contractPriceLine,
  contractStatusLine,
  contractTag,
  contractTitle,
  deliveredShare,
  type HeldLot,
  holdTag,
  isUnfixed,
} from "@/lib/my-coffee";
import { StageBadge } from "./lot-card";
import { ProgressBar } from "./progress-bar";
import { AppText, Button, Card } from "./ui";

function CardTop({
  title,
  subtitle,
  tag,
}: {
  title: string;
  subtitle: string;
  tag: { label: string; tone: Parameters<typeof StageBadge>[0]["tone"] };
}) {
  return (
    <View style={{ flexDirection: "row", gap: space.md, alignItems: "flex-start" }}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="title" weight="bold">
          {title}
        </AppText>
        <AppText tone="muted">{subtitle}</AppText>
      </View>
      <StageBadge {...tag} />
    </View>
  );
}

/** A live hold: tap to open the lot (to see the countdown or cancel). */
export function HoldCard({ hold, now }: { hold: HeldLot; now: number }) {
  if (!hold.lot) return null;
  const title = lotTitle(hold.lot);
  const tag = { label: holdTag(hold.expires_at, now), tone: "amber" as const };
  return (
    <Link href={{ pathname: "/lots/[id]", params: { id: hold.lot.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${title}. ${contractPriceLine(hold)}. ${tag.label}. Awaiting contract.`}
        accessibilityHint="Opens the lot, where you can cancel the hold"
      >
        <Card>
          <CardTop title={title} subtitle={contractPriceLine(hold)} tag={tag} />
          <ProgressBar share={0} />
          <AppText>Awaiting contract</AppText>
        </Card>
      </Pressable>
    </Link>
  );
}

export function ContractCard({ contract }: { contract: Contract }) {
  const router = useRouter();
  const unfixed = isUnfixed(contract);
  const canRelease =
    contract.status === "active" &&
    contract.stage === "in_store" &&
    !unfixed &&
    (contract.bags_left ?? 0) > 0;

  let action = null;
  if (unfixed && contract.fix_requested) {
    action = (
      <AppText variant="caption" tone="muted">
        Price fix asked for
      </AppText>
    );
  } else if (unfixed) {
    action = (
      <Button
        label="Fix price"
        variant="secondary"
        compact
        onPress={() => router.push({ pathname: "/fix/[id]", params: { id: contract.id } })}
      />
    );
  } else if (canRelease) {
    action = (
      <Button
        label="Release bags"
        variant="secondary"
        compact
        onPress={() => router.push({ pathname: "/release/[id]", params: { id: contract.id } })}
      />
    );
  }

  return (
    <Card>
      <CardTop
        title={contractTitle(contract)}
        subtitle={contractPriceLine(contract)}
        tag={contractTag(contract)}
      />
      <ProgressBar share={deliveredShare(contract)} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.md, flexWrap: "wrap" }}>
        <AppText style={{ flex: 1, minWidth: 150 }}>{contractStatusLine(contract)}</AppText>
        {action}
      </View>
    </Card>
  );
}
