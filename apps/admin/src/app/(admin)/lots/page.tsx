import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  Badge,
  EmptyState,
  LinkButton,
  Loading,
  PageHeader,
  Table,
  Td,
  Th,
  UsageBar,
} from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { processLabel, stageLabel, stageTone } from "@/lib/format";

export const metadata: Metadata = { title: "Lots" };

export default function LotsPage() {
  return (
    <>
      <PageHeader
        title="Lots"
        description="Every lot of coffee. Only published lots are visible to roasters."
        action={<LinkButton href="/lots/new">New lot</LinkButton>}
      />
      <Suspense fallback={<Loading />}>
        <LotsTable />
      </Suspense>
    </>
  );
}

async function LotsTable() {
  const { supabase } = await requireAdmin();
  const { data: lots, error } = await supabase
    .from("lots_with_stage")
    .select(
      `id, code, region, variety, process, sca_score, total_bags, free_bags,
       price_aud_per_kg, differential_usc_per_lb, is_published, stage,
       farms (name), shipments (reference)`,
    )
    .order("code");
  if (error) throw error;

  if (lots.length === 0) {
    return <EmptyState>No lots yet. Add one with “New lot”.</EmptyState>;
  }

  return (
    <Table>
      <thead>
        <tr>
          <Th>Lot</Th>
          <Th>Farm</Th>
          <Th>Stage</Th>
          <Th className="w-48">Free bags</Th>
          <Th>Price</Th>
          <Th>Roasters see it</Th>
        </tr>
      </thead>
      <tbody>
        {lots.map((lot) => (
          <tr key={lot.id}>
            <Td>
              <Link href={`/lots/${lot.id}`} className="font-medium hover:underline">
                {lot.code}
              </Link>
              <div className="text-muted">
                {lot.region} · {lot.process ? processLabel[lot.process] : ""} {lot.variety}
                {lot.sca_score !== null && ` · SCA ${lot.sca_score}`}
              </div>
            </Td>
            <Td>{lot.farms?.name}</Td>
            <Td>
              {lot.stage && <Badge tone={stageTone[lot.stage]}>{stageLabel[lot.stage]}</Badge>}
              {lot.shipments && <div className="mt-1 text-muted">{lot.shipments.reference}</div>}
            </Td>
            <Td>
              <div className="mb-1">
                <span className="font-medium">{lot.free_bags}</span>
                <span className="text-muted"> of {lot.total_bags}</span>
              </div>
              <UsageBar used={lot.free_bags ?? 0} total={lot.total_bags ?? 0} />
            </Td>
            <Td>
              {lot.price_aud_per_kg !== null && <div>A${lot.price_aud_per_kg.toFixed(2)}/kg</div>}
              {lot.differential_usc_per_lb !== null && (
                <div className="text-muted">C +{lot.differential_usc_per_lb}¢/lb</div>
              )}
            </Td>
            <Td>
              {lot.is_published ? <Badge tone="leaf">Published</Badge> : <Badge>Hidden</Badge>}
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
