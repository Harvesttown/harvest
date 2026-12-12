import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../login/actions";
import { NavLinks, NavList } from "./nav-links";

// Shell for every admin page. The parts that depend on who is logged in
// stream in behind Suspense so the shell itself shows instantly.
export default function AdminLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3">
          <Link href="/holds" className="flex items-center gap-2 font-semibold">
            <Image src="/logo.jpg" alt="" width={32} height={32} className="rounded-full" />
            Harvesttown
          </Link>
          <Suspense fallback={<NavList />}>
            <NavLinks />
          </Suspense>
          <Suspense>
            <WaitingCount />
          </Suspense>
          <div className="ml-auto flex items-center gap-3 text-sm text-muted">
            <Suspense>
              <SignedInAs />
            </Suspense>
            <form action={logout}>
              <button type="submit" className="hover:text-ink">
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}

async function SignedInAs() {
  const { email } = await requireAdmin();
  return <span>{email}</span>;
}

/** "4 waiting": open holds and roaster requests, so nothing is missed. */
async function WaitingCount() {
  const { supabase } = await requireAdmin();
  const head = { count: "exact", head: true } as const;
  const results = await Promise.all([
    supabase.from("reservations").select("id", head).eq("status", "held"),
    supabase.from("price_fix_requests").select("id", head).eq("status", "open"),
    supabase.from("releases").select("id", head).eq("status", "requested"),
    supabase.from("sample_requests").select("id", head).eq("status", "open"),
  ]);
  const [holds, ...requests] = results.map((result) => result.count ?? 0);
  const waiting = requests.reduce((sum, n) => sum + n, 0);
  if (holds === 0 && waiting === 0) return null;
  return (
    <span className="flex gap-2 text-xs">
      {holds > 0 && (
        <Link href="/holds" className="rounded-full bg-amber-bg px-2 py-1 font-semibold text-amber">
          {holds} {holds === 1 ? "hold" : "holds"} to confirm
        </Link>
      )}
      {waiting > 0 && (
        <Link
          href="/requests"
          className="rounded-full bg-amber-bg px-2 py-1 font-semibold text-amber"
        >
          {waiting} {waiting === 1 ? "request" : "requests"} waiting
        </Link>
      )}
    </span>
  );
}
