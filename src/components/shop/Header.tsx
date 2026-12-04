"use client";

import Link from "next/link";
import { useSelector } from "react-redux";
import { SHOP_NAME } from "@/lib/constants";
import { signOut, useSession } from "@/lib/auth-client";
import { selectCartCount } from "@/store/cartSlice";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

/**
 * Shop header: brand, product list, cart (with count), order tracking,
 * login / account, and the Admin link for admins.
 */
export function Header() {
  const cartCount = useSelector(selectCartCount);
  const { data: session } = useSession();
  const isAdmin = (session?.user as { is_admin?: boolean } | undefined)
    ?.is_admin;

  return (
    <header className="sticky top-0 z-10 bg-cream/90 shadow-[0_1px_0_0_rgba(23,20,15,0.08)] backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
        <Link href="/" className="font-display text-2xl font-extrabold lowercase tracking-[-0.02em]">
          {SHOP_NAME}
        </Link>
        <nav className="flex flex-1 items-center gap-4 text-sm">
          <Link href="/" className="hover:underline">
            Shop
          </Link>
          <Link href="/orders" className="hover:underline">
            Track order
          </Link>
          {isAdmin && (
            <Link href="/admin" className="hover:underline">
              Admin
            </Link>
          )}
        </nav>
        <Button asChild size="sm">
          <Link href="/cart">
            Cart {cartCount > 0 && <Badge variant="accent" className="ml-1 size-5 justify-center p-0">{cartCount}</Badge>}
          </Link>
        </Button>
        {session?.user ? (
          <button
            type="button"
            onClick={() => signOut()}
            className="text-sm hover:underline"
          >
            Log out
          </button>
        ) : (
          <Link href="/login" className="text-sm hover:underline">
            Log in
          </Link>
        )}
      </div>
    </header>
  );
}
