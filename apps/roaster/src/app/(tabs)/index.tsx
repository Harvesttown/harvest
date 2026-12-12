import { PageHeader } from "@/components/page-header";
import { AppText, Card, Screen } from "@/components/ui";
import { useAuth } from "@/lib/auth";

function greeting(hour = new Date().getHours()) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function Lots() {
  const { roaster } = useAuth();
  return (
    <Screen>
      <PageHeader
        eyebrow={`${greeting()}, ${roaster?.businessName ?? ""}`}
        title="Available lots"
      />
      <Card>
        <AppText weight="semibold">Lots are on their way</AppText>
        <AppText tone="muted">
          The lots catalogue arrives in the next update: farms, prices and bags left.
        </AppText>
      </Card>
    </Screen>
  );
}
