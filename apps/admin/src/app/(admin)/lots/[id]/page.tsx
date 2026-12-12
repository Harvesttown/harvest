import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card, Loading, PageHeader, SectionTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { updateLot } from "../actions";
import { LotForm } from "../lot-form";
import { lotFormOptions } from "../options";

export const metadata: Metadata = { title: "Edit lot" };

export default function EditLotPage({ params }: PageProps<"/lots/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <EditLot params={params} />
    </Suspense>
  );
}

async function EditLot({ params }: Pick<PageProps<"/lots/[id]">, "params">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const [{ data: lot, error }, options, { data: reservations }] = await Promise.all([
    supabase.from("lots").select("*").eq("id", id).maybeSingle(),
    lotFormOptions(supabase),
    supabase.from("reservations").select("bags, status").eq("lot_id", id),
  ]);
  if (error) throw error;
  if (!lot) notFound();

  const sum = (status: string) =>
    (reservations ?? []).filter((r) => r.status === status).reduce((n, r) => n + r.bags, 0);

  return (
    <>
      <PageHeader title={`Lot ${lot.code}`} description={`${lot.region} · ${lot.variety}`} />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total" value={lot.total_bags} />
        <Stat label="Free" value={lot.free_bags} />
        <Stat label="On hold" value={sum("held")} />
        <Stat label="Contracted" value={sum("confirmed")} />
      </div>
      <Card>
        <SectionTitle>Details</SectionTitle>
        <LotForm
          action={updateLot.bind(null, lot.id)}
          lot={lot}
          farms={options.farms}
          containers={options.containers}
          submitLabel="Save changes"
        />
      </Card>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 text-center">
      <div className="text-2xl font-semibold">{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}
