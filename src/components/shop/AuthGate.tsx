"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { Header } from "@/components/shop/Header";
import { Toast } from "@/components/shop/Toast";
import { SHOP_NAME } from "@/lib/constants";

/** Guests can only use the account forms. Hide shop content while auth resolves. */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const accountForm = pathname === "/login" || pathname === "/register";

  useEffect(() => {
    if (!accountForm && !isPending && !session?.user) router.replace("/login");
  }, [accountForm, isPending, session?.user, router]);

  if (!accountForm && (isPending || !session?.user)) return null;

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
