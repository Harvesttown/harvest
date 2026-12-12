import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { formatMonth, shipmentStatusLabel } from "@/lib/format";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Farms and containers for the lot form's dropdowns. */
export async function lotFormOptions(supabase: Supabase) {
  const [farms, containers] = await Promise.all([
    supabase.from("farms").select("id, name, region").order("name"),
    supabase
      .from("shipments")
      .select("id, reference, export_month, status")
      .order("export_month", { ascending: false }),
  ]);
  if (farms.error) throw farms.error;
  if (containers.error) throw containers.error;

  return {
    farms: farms.data.map((farm) => ({ value: farm.id, label: `${farm.name} (${farm.region})` })),
    containers: containers.data.map((container) => ({
      value: container.id,
      label: `${container.reference} · ${formatMonth(container.export_month)} · ${shipmentStatusLabel[container.status]}`,
    })),
  };
}
