"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  LayoutDashboard,
  Package,
  ShieldCheck,
  ShoppingBag,
  Star,
  TicketPercent,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true, adminOnly: true },
  { href: "/admin/products", label: "Products", icon: Package, exact: false, adminOnly: true },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag, exact: false, adminOnly: false },
  { href: "/admin/promo-codes", label: "Promo codes", icon: TicketPercent, exact: false, adminOnly: true },
  { href: "/admin/reviews", label: "Reviews", icon: Star, exact: false, adminOnly: true },
  { href: "/admin/staff", label: "Staff", icon: ShieldCheck, exact: false, adminOnly: true },
];

/**
 * Admin navigation (DESIGN.md §13). Active item = black pill with
 * cream text — never a faint grey. `orientation` picks the sidebar
 * (desktop, vertical) or the top bar (mobile, horizontal).
 */
export function AdminNav({
  orientation = "horizontal",
  isAdmin = true,
}: {
  orientation?: "vertical" | "horizontal";
  /** Staff (2026-12-19) see Orders only — the APIs enforce it too. */
  isAdmin?: boolean;
}) {
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((item) => isAdmin || !item.adminOnly);

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <nav
      className={cn(
        "flex gap-2 text-sm",
        orientation === "vertical" ? "flex-col" : "flex-row flex-wrap items-center",
      )}
      aria-label="Admin"
    >
      {items.map((item) => {
        const active = isActive(item.href, item.exact);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-10 items-center gap-2 rounded-full px-3 py-2 font-bold transition-colors",
              active
                ? "bg-ink text-cream"
                : "text-ink hover:bg-ink/5",
            )}
          >
            <Icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
      <Link
        href="/"
        className={cn(
          "flex min-h-10 items-center gap-2 rounded-full px-3 py-2 text-ink transition-colors hover:bg-ink/5",
          orientation === "vertical" && "mt-2 border-t border-ink/10 pt-4",
        )}
      >
        <ArrowLeft className="size-4" />
        Back to shop
      </Link>
    </nav>
  );
}
