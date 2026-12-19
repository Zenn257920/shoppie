"use client";

/**
 * Home hero + compact delivery/payment/refund info (UX demo
 * approved 2026-12-19): short hero (headline + CTA) so products
 * are visible right away. Gallery, stats band, category tiles
 * and campaign sections were removed — one category system
 * (chips in ShopHome) only.
 */

import { Button } from "@/components/ui/button";
import { formatKs } from "@/lib/utils";
import { DELIVERY_FEE_PER_ORDER_KYATS } from "@/lib/delivery-zones";
import { useLanguage } from "@/lib/i18n";
import { motion } from "framer-motion";
import { EASE, Reveal } from "./motion";

export function HomeHero() {
  const { t } = useLanguage();
  return (
    <section className="pb-2 pt-8 text-center sm:pt-10">
      <motion.h1
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.1, ease: EASE }}
        className="mx-auto max-w-3xl font-serif text-[clamp(38px,7vw,64px)] font-semibold leading-[1.05]"
      >
        {t("hero.titleA")}
        <em className="italic text-brand">{t("hero.titleAccent")}</em>
      </motion.h1>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.25, ease: EASE }}
        className="mt-5"
      >
        <Button asChild size="lg" className="group">
          <a href="#shop">
            {t("hero.cta")}
            <span className="ml-1 flex size-9 items-center justify-center rounded-full bg-white text-ink transition-colors group-hover:bg-brand group-hover:text-white">
              →
            </span>
          </a>
        </Button>
      </motion.div>
    </section>
  );
}

export function HomeInfo() {
  const { t } = useLanguage();
  const fee = formatKs(DELIVERY_FEE_PER_ORDER_KYATS);
  const columns = [
    { title: t("info.deliveryTitle"), body: t("info.deliveryBody", { fee }) },
    { title: t("info.paymentTitle"), body: t("info.paymentBody") },
    { title: t("info.refundTitle"), body: t("info.refundBody") },
  ];
  return (
    <section id="delivery" className="mt-12 scroll-mt-24 border-t border-line pt-8">
      <div className="grid gap-6 md:grid-cols-3 md:divide-x md:divide-line">
        {columns.map((c, i) => (
          <Reveal
            key={c.title}
            delay={i * 0.08}
            className="md:px-6 md:first:pl-0 md:last:pr-0"
          >
            <h3 className="font-display text-[17px] font-bold">{c.title}</h3>
            <p className="mt-1.5 text-sm text-ink-soft">{c.body}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
