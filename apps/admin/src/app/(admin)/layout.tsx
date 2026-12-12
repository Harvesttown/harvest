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
