"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n";

/**
 * Branded 404 (Kestrel × Lunera — DESIGN.md §22): paper background
 * from the root layout, Playfair headline, Baloo 2 buttons, orange
 * accent. Rendered inside AuthGate's header/footer shell, so this
 * is just the centred message block.
 */
export default function NotFound() {
  const { t } = useLanguage();
  return (
    <section className="py-16 text-center sm:py-24">
      <p className="font-display text-sm font-extrabold uppercase tracking-[0.3em] text-brand">
        404
      </p>
      <h1 className="mt-3 font-serif text-[clamp(34px,6vw,52px)] font-semibold leading-tight text-ink">
        {t("notFound.titleA")}
        <em className="italic text-brand">{t("notFound.titleAccent")}</em>
      </h1>
      <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
        {t("notFound.body")}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="rounded-full bg-ink px-6 py-3 font-display text-[15px] font-bold text-[#f7f3ec] transition-colors hover:bg-brand"
        >
          {t("notFound.backHome")}
        </Link>
        <Link
          href="/#shop"
          className="rounded-full border border-ink px-6 py-3 font-display text-[15px] font-bold text-ink transition-colors hover:border-brand hover:text-brand"
        >
          {t("auth.browseProducts")}
        </Link>
      </div>
    </section>
  );
}
