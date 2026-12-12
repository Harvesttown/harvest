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
import { formatDate, formatDateTime, processLabel } from "@/lib/format";
import { DispatchForm, FixPriceForm, SampleForm } from "./request-forms";

export const metadata: Metadata = { title: "Requests" };

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Adelaide" });

type LotRef = {
  id: string;
  code: string;
  region: string;
  variety: string;
  process: keyof typeof processLabel;
};

function LotCell({ lot }: { lot: LotRef }) {
  return (
    <>
      <Link href={`/lots/${lot.id}`} className="font-medium hover:underline">
        {lot.code}
      </Link>
      <div className="text-muted">
        {lot.region} · {processLabel[lot.process]} {lot.variety}
      </div>
    </>
  );
}

export default function RequestsPage() {
  return (
    <>
      <PageHeader
        title="Requests"
        description="What roasters have asked for in the app: prices to fix, bags to send from the warehouse, and samples."
      />
      <section className="space-y-3">
        <SectionTitle>Prices to fix</SectionTitle>
        <p className="text-sm text-muted">
          Contracts still on C + differential. Bags can&apos;t be released until the price is fixed.
        </p>
        <Suspense fallback={<Loading />}>
          <PricesToFix />
        </Suspense>
      </section>
      <section className="mt-10 space-y-3">
        <SectionTitle>Releases to dispatch</SectionTitle>
        <Suspense fallback={<Loading />}>
          <ReleasesToDispatch />
        </Suspense>
      </section>
      <section className="mt-10 space-y-3">
        <SectionTitle>Samples to send</SectionTitle>
        <Suspense fallback={<Loading />}>
          <SamplesToSend />
        </Suspense>
      </section>
    </>
  );
}

async function PricesToFix() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("contracts")
    .select(
      `id, bags, differential_usc_per_lb, signed_on,
       lots (id, code, region, variety, process),
       roasters (id, business_name),
       price_fix_requests (status, note, created_at)`,
    )
    .eq("pricing_type", "differential")
    .eq("status", "active")
    .is("price_aud_per_kg", null)
    .order("signed_on");
  if (error) throw error;

  if (data.length === 0) return <EmptyState>Every contract has a fixed price.</EmptyState>;

  // Contracts the roaster has asked about first.
  const rows = data
    .map((contract) => ({
      ...contract,
      request: contract.price_fix_requests.find((r) => r.status === "open") ?? null,
    }))
    .sort((a, b) => Number(!!b.request) - Number(!!a.request));

  return (
    <Table>
      <thead>
        <tr>
          <Th>Roaster</Th>
          <Th>Lot</Th>
          <Th>Bags</Th>
          <Th>Differential</Th>
          <Th>Asked</Th>
          <Th />
        </tr>
      </thead>
      <tbody>
        {rows.map((contract) => (
          <tr key={contract.id}>
            <Td className="font-medium">
              <Link href={`/roasters/${contract.roasters.id}`} className="hover:underline">
                {contract.roasters.business_name}
              </Link>
            </Td>
            <Td>
              <LotCell lot={contract.lots} />
            </Td>
            <Td>{contract.bags}</Td>
            <Td>C + {Number(contract.differential_usc_per_lb)}¢/lb</Td>
            <Td>
              {contract.request ? (
                <>
                  <Badge tone="amber">Fix asked for</Badge>
                  <div className="mt-1 text-muted">
                    {formatDateTime(contract.request.created_at)}
                  </div>
                  {contract.request.note && <div className="mt-1">“{contract.request.note}”</div>}
                </>
              ) : (
                <span className="text-muted">Not yet</span>
              )}
            </Td>
            <Td className="text-right">
              <FixPriceForm contractId={contract.id} />
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

async function ReleasesToDispatch() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("releases")
    .select(
      `id, bags, method, preferred_on, note, created_at,
       roasters (id, business_name),
       contracts (id, bags, lots (id, code, region, variety, process))`,
    )
    .eq("status", "requested")
    .order("preferred_on");
  if (error) throw error;

  if (data.length === 0) {
    return <EmptyState>Nothing to send. Roasters&apos; release requests appear here.</EmptyState>;
  }

  const now = today();
  return (
    <Table>
      <thead>
        <tr>
          <Th>Roaster</Th>
          <Th>Lot</Th>
          <Th>Bags</Th>
          <Th>How and when</Th>
          <Th />
        </tr>
      </thead>
      <tbody>
        {data.map((release) => (
          <tr key={release.id}>
            <Td className="font-medium">
              <Link href={`/roasters/${release.roasters.id}`} className="hover:underline">
                {release.roasters.business_name}
              </Link>
            </Td>
            <Td>
              <LotCell lot={release.contracts.lots} />
            </Td>
            <Td>
              {release.bags}
              <div className="text-muted">of {release.contracts.bags} on the contract</div>
            </Td>
            <Td>
              <Badge tone={release.method === "pickup" ? "sky" : "leaf"}>
                {release.method === "pickup" ? "Pickup" : "Delivery"}
              </Badge>
              <div className="mt-1">{formatDate(release.preferred_on)}</div>
              {release.note && <div className="mt-1 text-muted">“{release.note}”</div>}
            </Td>
            <Td className="text-right">
              <DispatchForm releaseId={release.id} today={now} />
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

async function SamplesToSend() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("sample_requests")
    .select(
      `id, note, created_at,
       roasters (id, business_name),
       lots (id, code, region, variety, process)`,
    )
    .eq("status", "open")
    .order("created_at");
  if (error) throw error;

  if (data.length === 0) {
    return <EmptyState>No samples to send. Requests from the lot page appear here.</EmptyState>;
  }

  const now = today();
  return (
    <Table>
      <thead>
        <tr>
          <Th>Roaster</Th>
          <Th>Lot</Th>
          <Th>Asked</Th>
          <Th />
        </tr>
      </thead>
      <tbody>
        {data.map((request) => (
          <tr key={request.id}>
            <Td className="font-medium">
              <Link href={`/roasters/${request.roasters.id}`} className="hover:underline">
                {request.roasters.business_name}
              </Link>
            </Td>
            <Td>
              <LotCell lot={request.lots} />
            </Td>
            <Td>
              {formatDateTime(request.created_at)}
              {request.note && <div className="mt-1 text-muted">“{request.note}”</div>}
            </Td>
            <Td className="text-right">
              <SampleForm sampleRequestId={request.id} today={now} />
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
