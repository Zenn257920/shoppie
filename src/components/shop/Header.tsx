"use client";

import Link from "next/link";
import { useSelector } from "react-redux";
import { SHOP_NAME } from "@/lib/constants";
import { signOut, useSession } from "@/lib/auth-client";
import { selectCartCount } from "@/store/cartSlice";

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
    <header className="sticky top-0 z-10 border-b bg-white">
      <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
        <Link href="/" className="text-xl font-bold">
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
        <Link
          href="/cart"
          className="rounded-full border px-3 py-1 text-sm hover:bg-gray-50"
        >
          Cart{cartCount > 0 ? ` (${cartCount})` : ""}
        </Link>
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
