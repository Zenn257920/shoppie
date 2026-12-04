"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSelector } from "react-redux";
import { ShoppingBag } from "lucide-react";
import { SHOP_NAME } from "@/lib/constants";
import { signOut, useSession } from "@/lib/auth-client";
import { selectCartCount } from "@/store/cartSlice";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/**
 * Shop header: brand, product list, cart (with count), order tracking,
 * login / account, and the Admin link for admins.
 *
 * Active nav link = bold + ink underline (DESIGN.md §13 — active is
 * never a faint grey).
 *
 * Mobile (DESIGN.md §14): the full row must fit a 360px screen, so the
 * brand shrinks, the "Shop" link hides (the brand already links home),
 * "Track order" shortens to "Orders", and the cart pill is icon-only
 * with its count badge.
 */
export function Header() {
  const cartCount = useSelector(selectCartCount);
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = (session?.user as { is_admin?: boolean } | undefined)
    ?.is_admin;

  const links = [
    { href: "/", label: "Shop", shortLabel: "Shop", hideOnMobile: true, active: pathname === "/" },
    { href: "/orders", label: "Track order", shortLabel: "Orders", hideOnMobile: false, active: pathname === "/orders" },
    ...(isAdmin
      ? [{ href: "/admin", label: "Admin", shortLabel: "Admin", hideOnMobile: false, active: pathname.startsWith("/admin") }]
      : []),
  ];

  return (
    <header className="sticky top-0 z-10 bg-cream/90 shadow-[0_1px_0_0_rgba(23,20,15,0.08)] backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2.5 sm:gap-4 sm:py-3">
        <Link href="/" className="shrink-0 font-display text-xl font-extrabold lowercase tracking-[-0.02em] sm:text-2xl">
          {SHOP_NAME}
        </Link>
        <nav className="flex min-w-0 flex-1 items-center gap-3 text-sm sm:gap-4">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={link.active ? "page" : undefined}
              className={cn(
                "shrink-0 hover:underline",
                link.hideOnMobile && "hidden sm:inline",
                link.active && "font-bold underline underline-offset-4 decoration-2",
              )}
            >
              <span className="sm:hidden">{link.shortLabel}</span>
              <span className="hidden sm:inline">{link.label}</span>
            </Link>
          ))}
        </nav>
        <Button asChild size="sm">
          <Link href="/cart" aria-label={`Cart, ${cartCount} items`}>
            <ShoppingBag className="size-4" />
            <span className="hidden sm:inline">Cart</span>
            {cartCount > 0 && <Badge variant="accent" className="ml-1 size-5 justify-center p-0">{cartCount}</Badge>}
          </Link>
        </Button>
        {session?.user ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => signOut()}>
            Log out
          </Button>
        ) : (
          <Button asChild variant="ghost" size="sm">
            <Link href="/login">Log in</Link>
          </Button>
        )}
      </div>
    </header>
  );
}
