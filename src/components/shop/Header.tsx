"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSelector } from "react-redux";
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
 */
export function Header() {
  const cartCount = useSelector(selectCartCount);
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = (session?.user as { is_admin?: boolean } | undefined)
    ?.is_admin;

  const links = [
    { href: "/", label: "Shop", active: pathname === "/" },
    { href: "/orders", label: "Track order", active: pathname === "/orders" },
    ...(isAdmin
      ? [{ href: "/admin", label: "Admin", active: pathname.startsWith("/admin") }]
      : []),
  ];

  return (
    <header className="sticky top-0 z-10 bg-cream/90 shadow-[0_1px_0_0_rgba(23,20,15,0.08)] backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
        <Link href="/" className="font-display text-2xl font-extrabold lowercase tracking-[-0.02em]">
          {SHOP_NAME}
        </Link>
        <nav className="flex flex-1 items-center gap-4 text-sm">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={link.active ? "page" : undefined}
              className={cn(
                "hover:underline",
                link.active && "font-bold underline underline-offset-4 decoration-2",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <Button asChild size="sm">
          <Link href="/cart">
            Cart {cartCount > 0 && <Badge variant="accent" className="ml-1 size-5 justify-center p-0">{cartCount}</Badge>}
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
