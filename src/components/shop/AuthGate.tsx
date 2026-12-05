"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { Header } from "@/components/shop/Header";
import { Toast } from "@/components/shop/Toast";
import { SHOP_NAME } from "@/lib/constants";

/**
 * Browsing is public: the storefront (/) and product detail
 * (/products/[id]) need no account — guests can see products, prices,
 * search and filters. Everything else (cart, checkout, orders, admin)
 * still needs a signed-in account: guests are sent to /login with a
 * `next` param so a successful sign-in returns them to the page they
 * were trying to reach. Account forms (/login, /register,
 * /forgot-password, /reset-password) are exempt — a logged-out buyer
 * must be able to reach the reset flow, or the link in the mail
 * would bounce them to /login instead. Hide shop content while auth
 * resolves (gated pages only).
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const accountForm =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password";
  const publicRoute = pathname === "/" || pathname.startsWith("/products/");

  useEffect(() => {
    if (
      !accountForm &&
      !publicRoute &&
      !isPending &&
      !session?.user
    ) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [accountForm, publicRoute, isPending, session?.user, router, pathname]);

  if (!accountForm && !publicRoute && (isPending || !session?.user))
    return null;

  return (
    <>
      {!accountForm && <Header />}
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
      {!accountForm && (
        <footer className="border-t border-ink/10 py-6 text-center text-sm text-muted-foreground">
          {SHOP_NAME} — Cash on Delivery, KBZPay, WavePay
        </footer>
      )}
      <Toast />
    </>
  );
}
