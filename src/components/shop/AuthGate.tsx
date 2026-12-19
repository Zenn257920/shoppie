"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { Header } from "@/components/shop/Header";
import { Toast } from "@/components/shop/Toast";
import { SHOP_NAME } from "@/lib/constants";
import { useLanguage } from "@/lib/i18n";

/**
 * Browsing is public: the storefront (/) and product detail
 * (/products/[id]) need no account — guests can see products, prices,
 * search and filters, and the guest cart (/cart). Checkout, orders, admin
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
  const publicRoute =
    pathname === "/" || pathname === "/cart" || pathname.startsWith("/products/");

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
      {!accountForm && <ShopFooter />}
      <Toast />
    </>
  );
}

/**
 * Ink footer (Kestrel × Lunera — DESIGN.md §22): brand + tagline,
 * Shop / Help / Contact columns, and a bottom bar with the copyright
 * and payment methods. Shop category links land on /?category=…,
 * which the home page reads as the initial filter.
 */
function ShopFooter() {
  const { t } = useLanguage();
  const shopLinks = [
    { href: "/", label: t("footer.allProducts") },
    { href: "/?category=Men", label: t("footer.men") },
    { href: "/?category=Women", label: t("footer.women") },
    { href: "/?category=Kids", label: t("footer.kids") },
  ];
  const helpLinks = [
    { href: "/#delivery", label: t("footer.deliveryFees") },
    { href: "/#delivery", label: t("footer.paymentOptions") },
    { href: "/#delivery", label: t("footer.refunds") },
  ];
  return (
    <footer className="bg-ink text-[#efe9dc]">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:grid-cols-2 md:grid-cols-4">
        <div>
          <p className="font-display text-4xl font-extrabold text-[#f7f2e7]">
            shoppie<span className="text-brand">.</span>
          </p>
          <p className="mt-3 text-sm text-[#b9b09c]">{t("footer.tagline")}</p>
        </div>
        <FooterColumn title={t("footer.shop")} links={shopLinks} />
        <FooterColumn title={t("footer.help")} links={helpLinks} />
        <div>
          <h3 className="font-display text-xs font-extrabold uppercase tracking-[0.2em] text-white">
            {t("footer.contact")}
          </h3>
          <ul className="mt-3 space-y-2 text-[15px]">
            <li>
              <a
                className="text-[#b9b09c] hover:text-brand"
                href="mailto:kkaunghtetzanthar@gmail.com"
              >
                kkaunghtetzanthar@gmail.com
              </a>
            </li>
            <li>
              <a
                className="text-[#b9b09c] hover:text-brand"
                href="tel:09666500045"
              >
                09-666500045
              </a>
            </li>
            <li>
              <Link className="text-[#b9b09c] hover:text-brand" href="/">
                shoppie.kaunghtetzanthar.com
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-[rgba(239,233,220,0.16)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-[13.5px] text-[#b9b09c]">
          <p>{t("footer.copyright", { name: SHOP_NAME })}</p>
          <p>COD · KBZPay · WavePay</p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <h3 className="font-display text-xs font-extrabold uppercase tracking-[0.2em] text-white">
        {title}
      </h3>
      <ul className="mt-3 space-y-2 text-[15px]">
        {links.map((link) => (
          <li key={link.href + link.label}>
            <Link className="text-[#b9b09c] hover:text-brand" href={link.href}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
