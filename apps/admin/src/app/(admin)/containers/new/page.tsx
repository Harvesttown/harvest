import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, Loading, PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { ContainerForm } from "./container-form";

export const metadata: Metadata = { title: "New container" };

export default function NewContainerPage() {
  return (
    <>
      <PageHeader title="New container" description="It starts as filling, at origin." />
      <Card>
        <Suspense fallback={<Loading />}>
          <NewContainerForm />
        </Suspense>
      </Card>
    </>
  );
}

async function NewContainerForm() {
  const { supabase } = await requireAdmin();
  const { data: warehouses, error } = await supabase
    .from("warehouses")
    .select("id, name, city")
    .eq("is_active", true)
    .order("name");
  if (error) throw error;

  return (
    <ContainerForm
      warehouses={warehouses.map((w) => ({ value: w.id, label: `${w.name} (${w.city})` }))}
    />
  );
}
