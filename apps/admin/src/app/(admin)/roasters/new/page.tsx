import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, Loading, PageHeader } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { createRoaster } from "../actions";
import { RoasterForm } from "../forms";

export const metadata: Metadata = { title: "New roaster" };

export default function NewRoasterPage() {
  return (
    <>
      <PageHeader
        title="New roaster"
        description="Add the business first. You can invite its people on the next page."
      />
      <Card>
        <Suspense fallback={<Loading />}>
          <NewRoasterForm />
        </Suspense>
      </Card>
    </>
  );
}

async function NewRoasterForm() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("app_settings").select("default_hold_hours").single();
  if (error) throw error;
  return (
    <RoasterForm
      action={createRoaster}
      defaultHoldHours={data.default_hold_hours}
      submitLabel="Add roaster"
    />
  );
}
