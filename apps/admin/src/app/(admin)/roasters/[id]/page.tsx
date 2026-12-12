import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Badge, Card, EmptyState, Loading, PageHeader, SectionTitle } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateRoaster } from "../actions";
import { InviteForm, RoasterForm } from "../forms";

export const metadata: Metadata = { title: "Roaster" };

export default function RoasterPage({ params }: PageProps<"/roasters/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Roaster params={params} />
    </Suspense>
  );
}

async function Roaster({ params }: Pick<PageProps<"/roasters/[id]">, "params">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const [{ data: roaster, error }, { data: settings }] = await Promise.all([
    supabase.from("roasters").select("*").eq("id", id).maybeSingle(),
    supabase.from("app_settings").select("default_hold_hours").single(),
  ]);
  if (error) throw error;
  if (!roaster) notFound();

  return (
    <>
      <PageHeader title={roaster.business_name} description={roaster.city ?? undefined} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle>Business details</SectionTitle>
          <RoasterForm
            action={updateRoaster.bind(null, roaster.id)}
            roaster={roaster}
            defaultHoldHours={settings?.default_hold_hours ?? 48}
            submitLabel="Save changes"
          />
        </Card>
        <Card>
          <SectionTitle>People who can log in</SectionTitle>
          <Suspense fallback={<Loading />}>
            <People roasterId={roaster.id} />
          </Suspense>
          <div className="mt-6 border-t border-line pt-6">
            <SectionTitle>Invite a person</SectionTitle>
            <p className="mb-3 text-sm text-muted">
              They get an email with a link to choose a password, then log in from the Harvesttown
              app.
            </p>
            <InviteForm roasterId={roaster.id} />
          </div>
        </Card>
      </div>
    </>
  );
}

async function People({ roasterId }: { roasterId: string }) {
  const { supabase } = await requireAdmin();
  const { data: members, error } = await supabase
    .from("roaster_members")
    .select("user_id, created_at")
    .eq("roaster_id", roasterId)
    .order("created_at");
  if (error) throw error;

  if (members.length === 0) {
    return <EmptyState>Nobody yet. Invite someone below.</EmptyState>;
  }

  // Emails live in Supabase Auth, which only the secret key can read.
  const admin = createAdminClient();
  const people = await Promise.all(
    members.map(async (member) => {
      const { data } = await admin.auth.admin.getUserById(member.user_id);
      return { ...member, user: data.user };
    }),
  );

  return (
    <ul className="divide-y divide-line">
      {people.map(({ user_id, created_at, user }) => (
        <li key={user_id} className="flex items-center justify-between py-2 text-sm">
          <span>{user?.email ?? "Unknown login"}</span>
          {user?.email_confirmed_at ? (
            <Badge tone="leaf">Active</Badge>
          ) : (
            <Badge tone="amber">Invited {formatDate(created_at)}</Badge>
          )}
        </li>
      ))}
    </ul>
  );
}
