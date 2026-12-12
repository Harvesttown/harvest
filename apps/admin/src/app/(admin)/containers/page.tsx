import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  Badge,
  Card,
  EmptyState,
  LinkButton,
  Loading,
  PageHeader,
  UsageBar,
} from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatMonth, shipmentStatusLabel, shipmentStatusTone } from "@/lib/format";
import { AdvanceForm } from "./advance-form";

export const metadata: Metadata = { title: "Containers" };

export default function ContainersPage() {
  return (
    <>
      <PageHeader
        title="Containers"
        description="Each container moves from filling, to on the water, to arrived. Its lots' stage follows it."
        action={<LinkButton href="/containers/new">New container</LinkButton>}
      />
      <Suspense fallback={<Loading />}>
        <ContainerList />
      </Suspense>
    </>
  );
}

async function ContainerList() {
  const { supabase } = await requireAdmin();
  const { data: containers, error } = await supabase
    .from("shipments")
    .select(
      `id, reference, export_month, dry_mill, container_size_ft, capacity_bags, origin_port,
       status, departed_on, eta_on, arrived_on,
       warehouses (city),
       lots (id, code, process, total_bags)`,
    )
    .order("export_month", { ascending: false });
  if (error) throw error;

  if (containers.length === 0) {
    return <EmptyState>No containers yet. Add one with “New container”.</EmptyState>;
  }

  // "Today" in Adelaide, as the default date for departures and arrivals.
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Adelaide" });

  return (
    <div className="space-y-4">
      {containers.map((container) => {
        const bags = container.lots.reduce((sum, lot) => sum + lot.total_bags, 0);
        return (
          <Card key={container.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-semibold">{container.reference}</h2>
                  <Badge tone={shipmentStatusTone[container.status]}>
                    {shipmentStatusLabel[container.status]}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-muted">
                  Export {formatMonth(container.export_month)}
                  {container.dry_mill && ` · ${container.dry_mill}`} · {container.container_size_ft}{" "}
                  ft · {container.origin_port} → {container.warehouses.city}
                </p>
              </div>
              <dl className="grid grid-cols-3 gap-4 text-sm">
                <Dates label="Departed" value={formatDate(container.departed_on)} />
                <Dates label="ETA" value={formatDate(container.eta_on)} />
                <Dates label="Arrived" value={formatDate(container.arrived_on)} />
              </dl>
            </div>

            <div className="mt-4">
              <div className="mb-1 flex justify-between text-sm">
                <span>
                  <span className="font-semibold">{bags}</span>
                  <span className="text-muted"> of {container.capacity_bags} bags</span>
                </span>
                <span className="text-muted">
                  {container.capacity_bags - bags} bags of space left
                </span>
              </div>
              <UsageBar used={bags} total={container.capacity_bags} />
              {container.lots.length > 0 && (
                <p className="mt-2 text-sm text-muted">
                  {container.lots.map((lot, index) => (
                    <span key={lot.id}>
                      {index > 0 && " · "}
                      <Link href={`/lots/${lot.id}`} className="hover:text-ink hover:underline">
                        {lot.code}
                      </Link>{" "}
                      ({lot.total_bags})
                    </span>
                  ))}
                </p>
              )}
            </div>

            {container.status !== "arrived" && (
              <div className="mt-4 border-t border-line pt-4">
                <AdvanceForm shipmentId={container.id} status={container.status} today={today} />
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}

function Dates({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
