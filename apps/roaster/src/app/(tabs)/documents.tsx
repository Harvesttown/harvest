import { PageHeader } from "@/components/page-header";
import { AppText, Card, Screen } from "@/components/ui";

export default function Documents() {
  return (
    <Screen>
      <PageHeader eyebrow="Contracts and invoices" title="Documents" />
      <Card>
        <AppText weight="semibold">No documents yet</AppText>
        <AppText tone="muted">Contracts for your confirmed reservations will show here.</AppText>
      </Card>
    </Screen>
  );
}
