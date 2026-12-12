import { PageHeader } from "@/components/page-header";
import { AppText, Card, Screen } from "@/components/ui";

export default function MyCoffee() {
  return (
    <Screen>
      <PageHeader eyebrow="Your reservations" title="My coffee" />
      <Card>
        <AppText weight="semibold">Nothing to show yet</AppText>
        <AppText tone="muted">
          Your held and confirmed bags, and where their containers are, will show here.
        </AppText>
      </Card>
    </Screen>
  );
}
