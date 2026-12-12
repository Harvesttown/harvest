import type { Metadata } from "next";
import { Suspense } from "react";
import {
  Card,
  EmptyState,
  Loading,
  PageHeader,
  SectionTitle,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { FarmForm } from "./farm-form";

export const metadata: Metadata = { title: "Farms" };

export default function FarmsPage() {
  return (
    <>
      <PageHeader title="Farms" description="Farms and cooperatives that lots come from." />
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Suspense fallback={<Loading />}>
          <FarmList />
        </Suspense>
        <Card>
          <SectionTitle>Add a farm</SectionTitle>
          <FarmForm />
        </Card>
      </div>
    </>
  );
}

async function FarmList() {
  const { supabase } = await requireAdmin();
  const { data: farms, error } = await supabase
    .from("farms")
    .select("id, name, producer_type, region, municipality, country_code, lots (id)")
    .order("name");
  if (error) throw error;

  if (farms.length === 0) return <EmptyState>No farms yet.</EmptyState>;

  return (
    <Table>
      <thead>
        <tr>
          <Th>Name</Th>
          <Th>Where</Th>
          <Th>Lots</Th>
        </tr>
      </thead>
      <tbody>
        {farms.map((farm) => (
          <tr key={farm.id}>
            <Td>
              <div className="font-medium">{farm.name}</div>
              <div className="text-muted">
                {farm.producer_type === "cooperative" ? "Cooperative" : "Farm"}
              </div>
            </Td>
            <Td>
              {[farm.municipality, farm.region, farm.country_code].filter(Boolean).join(", ")}
            </Td>
            <Td>{farm.lots.length}</Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
