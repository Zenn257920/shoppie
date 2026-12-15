"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { motion } from "framer-motion";
import { SOFT_SPRING } from "./motion";
import { LogOut, ShoppingBag } from "lucide-react";
import { signOut, useSession } from "@/lib/auth-client";
import { selectCartCount } from "@/store/cartSlice";
import { DELIVERY_FEE_PER_ORDER_KYATS } from "@/lib/delivery-zones";
import { formatKs } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useLanguage, type Lang } from "@/lib/i18n";

/**
 * Shop header: ink announcement bar (delivery + payment, Kestrel ×
 * Lunera — DESIGN.md §22) over the sticky header — brand, product
 * list, cart (with count), my orders, login / account, and the Admin
 * link for admins.
 *
 * Active nav link = bold + orange underline (never a faint grey).
 * Nav labels are small caps with wide letterspacing, like the demo.
 *
 * Mobile (DESIGN.md §14): the full row must fit a 360px screen, so the
 * brand shrinks, the "Shop" link hides (the brand already links home),
 * "My orders" shortens to "Orders", and the cart pill is icon-only
 * with its count badge.
 */
export function Header() {
  const { lang, setLang, t } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
    router.refresh();
  };
  const cartCount = useSelector(selectCartCount);
  const { data: session } = useSession();
  const isAdmin = (session?.user as { is_admin?: boolean } | undefined)
    ?.is_admin;

  const links = [
    { href: "/", label: t("nav.shop"), shortLabel: t("nav.shop"), hideOnMobile: true, hideBelow360: false, active: pathname === "/" },
    // Order history is account-only now: guests see no orders link.
    // Signed-in users see "My orders" (shortened to "Orders" on mobile,
    // DESIGN.md §14).
    ...(session?.user
      ? [{ href: "/orders", label: t("nav.myOrders"), shortLabel: t("nav.ordersShort"), hideOnMobile: false, hideBelow360: false, active: pathname === "/orders" }]
      : []),
    ...(isAdmin
      ? [{ href: "/admin", label: t("nav.admin"), shortLabel: t("nav.admin"), hideOnMobile: false, hideBelow360: true, active: pathname.startsWith("/admin") }]
      : []),
  ];

  return (
    <>
      {/* Announcement bar — scrolls away; only the header below sticks. */}
      <div className="bg-ink px-4 py-2 text-center text-[12.5px] font-bold uppercase tracking-[0.08em] text-[#f7f2e7]">
        {t("announce.flat")}{" "}
        <span className="text-brand">
          {formatKs(DELIVERY_FEE_PER_ORDER_KYATS)}
        </span>{" "}
        {t("announce.rest")}
      </div>
      <header className="sticky top-0 z-10 border-b border-line bg-cream/90 backdrop-blur">
        <div className="mx-auto flex min-h-[68px] max-w-5xl items-center gap-1 px-2.5 py-2.5 sm:gap-4 sm:px-4 sm:py-3">
          {/* Brand: the shoppie logo (public/shoppie-logo.png, 2736×912
              wide lockup). h-4 below 360px / h-5 below sm (48/60px
              wide) so the row — logo + Orders + language toggle +
              cart + log in/out, cart badge included — still fits
              320px; h-10 on desktop. The PNG's cream
              background matches the header's bg-cream, so it blends. */}
          <Link href="/" className="shrink-0" aria-label={t("nav.homeAria")}>
            <Image
              src="/shoppie-logo.png"
              alt="shoppie"
              width={2736}
              height={912}
              priority
              className="h-4 w-auto min-[360px]:h-5 sm:h-10"
            />
          </Link>
          <nav className="flex min-w-0 flex-1 items-center gap-2 text-sm sm:gap-4">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={link.active ? "page" : undefined}
                className={cn(
                  "shrink-0 text-[12.5px] font-extrabold uppercase tracking-[0.16em] hover:text-brand hover:underline hover:decoration-brand hover:decoration-2 hover:underline-offset-4",
                  link.hideOnMobile && "hidden sm:inline",
                  // The Admin link hides below 360px: at 320px the row
                  // (logo + Orders + Admin + cart + Log out) is ~90px too
                  // wide, and the nav (flex-1 min-w-0) collapses so the
                  // Admin link slides under the cart pill and disappears.
                  // On /admin pages the AdminNav pill bar still gives full
                  // admin navigation; at 360px and up the link is back.
                  link.hideBelow360 && "max-[359px]:hidden",
                  link.active && "font-extrabold text-brand underline decoration-brand decoration-2 underline-offset-4",
                )}
              >
                <span className="sm:hidden">{link.shortLabel}</span>
                <span className="hidden sm:inline">{link.label}</span>
              </Link>
            ))}
          </nav>
          {/* EN | မြန်မာ toggle — compact pill so the mobile row
              fits; active side is ink-filled like the active filter
              chips (DESIGN.md §7/§22). */}
          <div
            role="group"
            aria-label={t("lang.toggleAria")}
            className="flex shrink-0 items-center rounded-full border-[1.5px] border-ink p-0.5 text-[11px] font-extrabold leading-none sm:text-xs"
          >
            {(
              [
                { value: "en", label: "EN" },
                { value: "my", label: "မြန်မာ" },
              ] as { value: Lang; label: string }[]
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={lang === option.value}
                onClick={() => setLang(option.value)}
                className={cn(
                  "rounded-full px-1.5 py-1.5 sm:px-2.5",
                  lang === option.value
                    ? "bg-ink text-cream"
                    : "text-ink hover:text-brand",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
          <Button asChild size="sm" className="px-2 sm:px-4">
            <Link
              href="/cart"
              aria-label={t("nav.cartAria", { count: cartCount })}
            >
              <ShoppingBag className="size-4" />
              <span className="hidden sm:inline">{t("nav.cart")}</span>
              {cartCount > 0 && (
                <motion.span
                  key={cartCount}
                  initial={{ scale: 0.55 }}
                  animate={{ scale: 1 }}
                  transition={SOFT_SPRING}
                  className="ml-1 inline-flex"
                >
                  <Badge className="size-5 justify-center bg-brand p-0 text-white">
                    {cartCount}
                  </Badge>
                </motion.span>
              )}
            </Link>
          </Button>
          {session?.user ? (
            // Log out is icon-only below sm: the text button is ~85px
            // wide and the crowded row would overflow at 320–360px for a
            // signed-in user (the cart badge makes it worse). The icon
            // button is 40px; text returns at sm and up.
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="sm:hidden"
                aria-label={t("nav.logOut")}
                onClick={handleSignOut}
              >
                <LogOut />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="hidden sm:inline-flex"
                onClick={handleSignOut}
              >
                {t("nav.logOut")}
              </Button>
            </>
          ) : (
            <Button asChild variant="ghost" size="sm" className="px-2 sm:px-4">
              <Link href="/login">{t("nav.logIn")}</Link>
            </Button>
          )}
        </div>
      </header>
    </>
  );
}
