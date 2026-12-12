import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, Loading, PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { createLot } from "../actions";
import { LotForm } from "../lot-form";
import { lotFormOptions } from "../options";

export const metadata: Metadata = { title: "New lot" };

export default function NewLotPage() {
  return (
    <>
      <PageHeader title="New lot" />
      <Card>
        <Suspense fallback={<Loading />}>
          <NewLotForm />
        </Suspense>
      </Card>
    </>
  );
}

async function NewLotForm() {
  const { supabase } = await requireAdmin();
  const { farms, containers } = await lotFormOptions(supabase);
  return <LotForm action={createLot} farms={farms} containers={containers} submitLabel="Add lot" />;
}
