import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  Card,
  EmptyState,
  LinkButton,
  Loading,
  PageHeader,
  SectionTitle,
  Table,
  Td,
  Th,
} from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { DefaultHoldForm } from "./forms";

export const metadata: Metadata = { title: "Roasters" };

export default function RoastersPage() {
  return (
    <>
      <PageHeader
        title="Roasters"
        description="Roaster businesses and the people who can log in for them."
        action={<LinkButton href="/roasters/new">New roaster</LinkButton>}
      />
      <Suspense fallback={<Loading />}>
        <RoasterList />
      </Suspense>
      <div className="mt-10">
        <SectionTitle>Holds</SectionTitle>
        <Card>
          <Suspense fallback={<Loading />}>
            <DefaultHold />
          </Suspense>
        </Card>
      </div>
    </>
  );
}

async function RoasterList() {
  const { supabase } = await requireAdmin();
  const [{ data: roasters, error }, { data: settings }] = await Promise.all([
    supabase
      .from("roasters")
      .select(
        "id, business_name, city, contact_name, contact_email, hold_hours, roaster_members (user_id)",
      )
      .order("business_name"),
    supabase.from("app_settings").select("default_hold_hours").single(),
  ]);
  if (error) throw error;

  if (roasters.length === 0) {
    return <EmptyState>No roasters yet. Add one with “New roaster”.</EmptyState>;
  }

  return (
    <Table>
      <thead>
        <tr>
          <Th>Business</Th>
          <Th>Contact</Th>
          <Th>People</Th>
          <Th>Hold length</Th>
        </tr>
      </thead>
      <tbody>
        {roasters.map((roaster) => (
          <tr key={roaster.id}>
            <Td>
              <Link href={`/roasters/${roaster.id}`} className="font-medium hover:underline">
                {roaster.business_name}
              </Link>
              {roaster.city && <div className="text-muted">{roaster.city}</div>}
            </Td>
            <Td>
              {roaster.contact_name && <div>{roaster.contact_name}</div>}
              <div className="text-muted">{roaster.contact_email}</div>
            </Td>
            <Td>{roaster.roaster_members.length}</Td>
            <Td>
              {roaster.hold_hours !== null ? (
                `${roaster.hold_hours} h`
              ) : (
                <span className="text-muted">Default ({settings?.default_hold_hours} h)</span>
              )}
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

async function DefaultHold() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("app_settings").select("default_hold_hours").single();
  if (error) throw error;
  return <DefaultHoldForm hours={data.default_hold_hours} />;
}
