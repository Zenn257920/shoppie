"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSelector } from "react-redux";
import { ShoppingBag } from "lucide-react";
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
        {/* Brand: the shoppie logo (public/shoppie-logo.png, 2736×912
            wide lockup). h-7 on mobile so the row still fits 360px
            (the logo is 3:1, so 28px tall = 84px wide — about the same
            as the old text wordmark), h-10 on desktop. The PNG's cream
            background matches the header's bg-cream, so it blends. */}
        <Link href="/" className="shrink-0" aria-label="shoppie — home">
          <Image
            src="/shoppie-logo.png"
            alt="shoppie"
            width={2736}
            height={912}
            priority
            className="h-7 w-auto sm:h-10"
          />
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
