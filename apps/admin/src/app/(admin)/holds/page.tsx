import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  Badge,
  EmptyState,
  Loading,
  PageHeader,
  SectionTitle,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import {
  formatDateTime,
  formatPrice,
  processLabel,
  reservationStatusLabel,
  reservationStatusTone,
  timeLeft,
} from "@/lib/format";
import { HoldActions } from "./hold-actions";

export const metadata: Metadata = { title: "Holds" };

const RESERVATION_FIELDS = `id, bags, status, expires_at, created_at, updated_at, pricing_type,
  price_aud_per_kg, differential_usc_per_lb,
  lots (id, code, region, variety, process),
  roasters (id, business_name)`;

export default function HoldsPage() {
  return (
    <>
      <PageHeader
        title="Holds"
        description="Bags roasters have reserved. Confirm a hold to turn it into a contract, or cancel it to put the bags back on sale."
      />
      <Suspense fallback={<Loading />}>
        <WaitingHolds />
      </Suspense>
      <div className="mt-10">
        <SectionTitle>Recent activity</SectionTitle>
        <Suspense fallback={<Loading />}>
          <RecentHolds />
        </Suspense>
      </div>
    </>
  );
}

async function WaitingHolds() {
  const { supabase } = await requireAdmin();
  const { data: holds, error } = await supabase
    .from("reservations")
    .select(RESERVATION_FIELDS)
    .eq("status", "held")
    .order("expires_at");
  if (error) throw error;

  if (holds.length === 0) {
    return <EmptyState>No holds waiting. New reservations from roasters appear here.</EmptyState>;
  }

  return (
    <Table>
      <thead>
        <tr>
          <Th>Roaster</Th>
          <Th>Lot</Th>
          <Th>Bags</Th>
          <Th>Price</Th>
          <Th>Expires</Th>
          <Th />
        </tr>
      </thead>
      <tbody>
        {holds.map((hold) => {
          const left = timeLeft(hold.expires_at);
          return (
            <tr key={hold.id}>
              <Td className="font-medium">
                <Link href={`/roasters/${hold.roasters.id}`} className="hover:underline">
                  {hold.roasters.business_name}
                </Link>
              </Td>
              <Td>
                <Link href={`/lots/${hold.lots.id}`} className="font-medium hover:underline">
                  {hold.lots.code}
                </Link>
                <div className="text-muted">
                  {hold.lots.region} · {processLabel[hold.lots.process]} {hold.lots.variety}
                </div>
              </Td>
              <Td>{hold.bags}</Td>
              <Td>
                {formatPrice(
                  hold.pricing_type,
                  hold.price_aud_per_kg,
                  hold.differential_usc_per_lb,
                )}
              </Td>
              <Td>
                {left === "overdue" ? (
                  <Badge tone="danger">Overdue, releasing</Badge>
                ) : (
                  <>
                    <div>{left}</div>
                    <div className="text-muted">{formatDateTime(hold.expires_at)}</div>
                  </>
                )}
              </Td>
              <Td className="text-right">
                <HoldActions reservationId={hold.id} />
              </Td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}

async function RecentHolds() {
  const { supabase } = await requireAdmin();
  const { data: holds, error } = await supabase
    .from("reservations")
    .select(RESERVATION_FIELDS)
    .neq("status", "held")
    .order("updated_at", { ascending: false })
    .limit(20);
  if (error) throw error;

  if (holds.length === 0) return <EmptyState>Nothing yet.</EmptyState>;

  return (
    <Table>
      <thead>
        <tr>
          <Th>Roaster</Th>
          <Th>Lot</Th>
          <Th>Bags</Th>
          <Th>Status</Th>
          <Th>Updated</Th>
        </tr>
      </thead>
      <tbody>
        {holds.map((hold) => (
          <tr key={hold.id}>
            <Td>{hold.roasters.business_name}</Td>
            <Td>{hold.lots.code}</Td>
            <Td>{hold.bags}</Td>
            <Td>
              <Badge tone={reservationStatusTone[hold.status]}>
                {reservationStatusLabel[hold.status]}
              </Badge>
            </Td>
            <Td className="text-muted">{formatDateTime(hold.updated_at)}</Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
