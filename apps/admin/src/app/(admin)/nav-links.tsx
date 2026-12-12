"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const NAV_ITEMS = [
  { href: "/holds", label: "Holds" },
  { href: "/requests", label: "Requests" },
  { href: "/lots", label: "Lots" },
  { href: "/containers", label: "Containers" },
  { href: "/roasters", label: "Roasters" },
  { href: "/farms", label: "Farms" },
];

export function NavLinks() {
  const pathname = usePathname();
  return <NavList active={(href) => pathname === href || pathname.startsWith(`${href}/`)} />;
}

export function NavList({ active = () => false }: { active?: (href: string) => boolean }) {
  return (
    <nav className="flex flex-wrap gap-1">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`rounded-full px-3 py-1.5 text-sm font-medium ${
            active(item.href) ? "bg-surface-2 text-ink" : "text-muted hover:text-ink"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
