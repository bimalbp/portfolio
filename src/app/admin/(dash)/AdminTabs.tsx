"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "Site" },
  { href: "/admin/resume", label: "Resume" },
  { href: "/admin/knowledge", label: "Knowledge" },
  { href: "/admin/links", label: "Links" },
  { href: "/admin/posts", label: "Ramblings" },
  { href: "/admin/pics", label: "Pics" },
  { href: "/admin/calendar", label: "Calendar" },
];

export function AdminTabs() {
  const path = usePathname();
  return (
    <nav className="admin-tabs" aria-label="Admin sections">
      {TABS.map((t) => {
        const active = t.href === "/admin" ? path === "/admin" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
