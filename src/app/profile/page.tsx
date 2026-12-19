"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Heart,
  LayoutDashboard,
  LogOut,
  Mail,
  Package,
  Phone,
} from "lucide-react";
import { signOut, useSession } from "@/lib/auth-client";
import { useLanguage, type Lang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** localStorage key for the SAVE toggle (ShopHome / ProductDetail). */
const SAVED_KEY = "shoppie:saved:v1";

/**
 * Profile (/profile): the signed-in customer's account page —
 * name / email / phone, My orders, Saved items, the EN/မြန်မာ
 * toggle, the Admin/Staff panel link for those roles, and Sign
 * out at the bottom (moved here from the header). Guests never
 * see it: AuthGate sends them to /login?next=/profile, same as
 * checkout/orders/admin. There is no saved delivery address in
 * the data model (addresses live on each order), so none is shown.
 */
export default function ProfilePage() {
  const { lang, setLang, t } = useLanguage();
  const router = useRouter();
  const { data: session } = useSession();
  const [savedCount, setSavedCount] = useState(0);

  // Saved ids live in localStorage only — read after mount so the
  // first client render matches SSR.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      setSavedCount(
        Array.isArray(parsed)
          ? parsed.filter((x): x is string => typeof x === "string").length
          : 0,
      );
    } catch {
      setSavedCount(0);
    }
  }, []);

  const user = session?.user;
  // AuthGate already redirects guests; render nothing while the
  // session resolves or the redirect is in flight.
  if (!user) return null;

  const isAdmin = (user as { is_admin?: boolean }).is_admin;
  const isStaff = (user as { is_staff?: boolean }).is_staff;
  const phone = (user as { phone?: string | null }).phone;

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
    router.refresh();
  };

  const linkRowClass =
    "flex min-h-14 items-center gap-3 px-4 py-2 font-bold text-ink hover:text-brand";
  const iconClass = "size-5 shrink-0 text-muted-foreground";

  return (
    <div className="mx-auto w-full max-w-xl">
      <h1 className="font-serif text-3xl font-semibold">
        {t("profile.title")}
      </h1>

      <section className="mt-5 rounded-2xl border border-line bg-white p-4 sm:p-5">
        <div className="flex items-center gap-4">
          <span
            aria-hidden
            className="flex size-14 shrink-0 items-center justify-center rounded-full bg-lemon font-display text-2xl font-extrabold text-ink"
          >
            {user.name.trim().charAt(0).toUpperCase() || "?"}
          </span>
          <p className="min-w-0 truncate font-display text-xl font-extrabold">
            {user.name}
          </p>
        </div>
        <dl className="mt-4 space-y-3 border-t border-line pt-4 text-[15px]">
          <div className="flex min-h-11 items-center gap-3">
            <Mail className={iconClass} aria-hidden />
            <dt className="w-20 shrink-0 text-muted-foreground">
              {t("profile.email")}
            </dt>
            <dd className="min-w-0 break-all font-semibold">{user.email}</dd>
          </div>
          {phone && (
            <div className="flex min-h-11 items-center gap-3">
              <Phone className={iconClass} aria-hidden />
              <dt className="w-20 shrink-0 text-muted-foreground">
                {t("profile.phone")}
              </dt>
              <dd className="font-semibold">{phone}</dd>
            </div>
          )}
        </dl>
      </section>

      <nav className="mt-4 divide-y divide-line rounded-2xl border border-line bg-white">
        <Link href="/orders" className={linkRowClass}>
          <Package className={iconClass} aria-hidden />
          <span className="flex-1">{t("nav.myOrders")}</span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </Link>
        <Link href="/?category=saved" className={linkRowClass}>
          <Heart className={iconClass} aria-hidden />
          <span className="flex-1">{t("profile.saved")}</span>
          {savedCount > 0 && (
            <span className="flex size-6 items-center justify-center rounded-full bg-brand text-xs font-extrabold text-white">
              {savedCount}
            </span>
          )}
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </Link>
        {(isAdmin || isStaff) && (
          <Link
            href={isAdmin ? "/admin" : "/admin/orders"}
            className={linkRowClass}
          >
            <LayoutDashboard className={iconClass} aria-hidden />
            <span className="flex-1">
              {isAdmin ? t("profile.adminPanel") : t("profile.staffPanel")}
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        )}
        <div className="flex min-h-14 items-center gap-3 px-4 py-2">
          <span className="flex-1 font-bold">{t("profile.language")}</span>
          <div
            role="group"
            aria-label={t("lang.toggleAria")}
            className="flex shrink-0 items-center rounded-full border-[1.5px] border-ink p-0.5 text-xs font-extrabold leading-none"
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
                  "flex min-h-11 min-w-11 items-center justify-center rounded-full px-3",
                  lang === option.value
                    ? "bg-ink text-cream"
                    : "text-ink hover:text-brand",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      <Button
        type="button"
        variant="secondary"
        onClick={handleSignOut}
        className="mt-6 min-h-12 w-full border-[1.5px] border-ink"
      >
        <LogOut aria-hidden />
        {t("nav.logOut")}
      </Button>
    </div>
  );
}
