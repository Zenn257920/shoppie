"use client";

/**
 * Copy-bearing home sections (hero, stats band, campaign split,
 * 03 / Good to know) as client components so they can use t() for
 * the EN/မြန်မာ toggle. Extracted from src/app/page.tsx, which stays
 * a server component and keeps fetching products + reading
 * ?category= exactly as before — it only passes plain data down
 * (gallery slots, delivery-area count, campaign photo).
 */

import { Button } from "@/components/ui/button";
import { HeroGallery, type GallerySlot } from "./HeroGallery";
import { formatKs } from "@/lib/utils";
import { DELIVERY_FEE_PER_ORDER_KYATS } from "@/lib/delivery-zones";
import { useLanguage } from "@/lib/i18n";
import { motion } from "framer-motion";
import { EASE, Reveal } from "./motion";

/** Small numbered eyebrow over a section title (DESIGN.md §22). */
function Eyebrow({ index, label }: { index: string; label: string }) {
  return (
    <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-muted-foreground">
      <span className="text-brand">{index}</span> / {label}
    </p>
  );
}

export function HomeHero({
  slots,
  deliveryAreas,
}: {
  slots: GallerySlot[];
  deliveryAreas: number;
}) {
  const { t } = useLanguage();

  const stats = [
    { num: String(deliveryAreas), unit: "+", label: t("stats.deliveryAreas") },
    {
      num: formatKs(DELIVERY_FEE_PER_ORDER_KYATS),
      unit: "",
      label: t("stats.flatFee"),
    },
    { num: "2", unit: t("stats.unitDays"), label: t("stats.yangonDelivery") },
    { num: "1", unit: t("stats.unitHr"), label: t("stats.proofCheck") },
  ];

  return (
    <>
      {/* Centred editorial hero (DESIGN.md §22): eyebrow, Playfair
          headline with the orange italic word, one subline, a black
          pill CTA + a text link, then the arc gallery of real product
          photos. The wordmark lives in the header already, so the
          hero does not repeat it. In Myanmar mode the headline font
          switches via globals.css (html[data-lang="my"]). */}
      <section className="pb-10 pt-8 text-center sm:pt-12">
        {/* Hero entrance (DESIGN.md §27): eyebrow, headline, subline
            and CTA fade + rise in sequence on load — short delays so
            the headline is readable almost immediately. */}
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.05, ease: EASE }}
          className="flex items-center justify-center gap-3 text-xs font-extrabold uppercase tracking-[0.34em] text-muted-foreground"
        >
          <span aria-hidden className="h-px w-10 bg-line" />
          {t("hero.eyebrow")}
          <span aria-hidden className="h-px w-10 bg-line" />
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.15, ease: EASE }}
          className="mx-auto mt-4 max-w-3xl font-serif text-[clamp(46px,8.4vw,92px)] font-semibold leading-[1.04]"
        >
          {t("hero.titleA")}
          <em className="italic text-brand">{t("hero.titleAccent")}</em>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.28, ease: EASE }}
          className="mx-auto mt-4 max-w-[560px] text-base text-ink-soft"
        >
          {t("hero.subline")}
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.38, ease: EASE }}
          className="mt-6 flex flex-wrap items-center justify-center gap-4"
        >
          <Button asChild size="lg" className="group">
            <a href="#shop">
              {t("hero.cta")}
              <span className="ml-1 flex size-9 items-center justify-center rounded-full bg-white text-ink transition-colors group-hover:bg-brand group-hover:text-white">
                →
              </span>
            </a>
          </Button>
          <a
            href="#categories"
            className="font-bold underline decoration-brand decoration-2 underline-offset-4"
          >
            {t("hero.browseCategories")}
          </a>
        </motion.div>
        <HeroGallery slots={slots} />
      </section>

      {/* Stats band (Kestrel): hairline rules, four facts. Every value
          comes from the confirmed shop data — delivery areas and fee
          from delivery-zones.ts, proof check from the confirmed policy. */}
      <section
        aria-label={t("stats.aria")}
        className="grid grid-cols-2 gap-y-6 border-y border-line py-6 md:grid-cols-4"
      >
        {stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.07} y={12} className="text-center">
            <p className="font-display text-[clamp(24px,3.4vw,34px)] font-extrabold leading-none">
              {s.num}
              {s.unit && <span className="text-brand">{s.unit}</span>}
            </p>
            <p className="mt-2 text-xs font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
              {s.label}
            </p>
          </Reveal>
        ))}
      </section>
    </>
  );
}

export function HomeCampaignInfo({
  campaignImage,
}: {
  campaignImage: { imageUrl: string; name: string } | null;
}) {
  const { t } = useLanguage();
  const fee = formatKs(DELIVERY_FEE_PER_ORDER_KYATS);

  const infoColumns = [
    {
      title: t("info.deliveryTitle"),
      body: t("info.deliveryBody", { fee }),
      extra: null,
    },
    {
      title: t("info.paymentTitle"),
      body: t("info.paymentBody"),
      extra: null,
    },
    {
      title: t("info.refundTitle"),
      body: t("info.refundBody"),
      extra: null,
    },
  ];

  return (
    <>
      {/* Campaign split: one real product photo against a warm panel,
          Baloo 2 uppercase headline (the Kestrel display treatment —
          deliberately not Playfair here, DESIGN.md §22). */}
      <Reveal className="mt-12">
      <section className="overflow-hidden rounded bg-panel md:grid md:grid-cols-2">
        <div className="relative min-h-[320px] md:min-h-[420px]">
          {campaignImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={campaignImage.imageUrl}
              alt={campaignImage.name}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center bg-lemon font-display text-7xl font-extrabold text-ink/40">
              S
            </span>
          )}
        </div>
        <div className="p-[clamp(30px,5vw,62px)]">
          <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-muted-foreground">
            {t("campaign.kicker")}
          </p>
          <h2 className="mt-3 font-display text-[clamp(32px,4.6vw,52px)] font-extrabold uppercase leading-[1.05]">
            {t("campaign.titleA")}
            <span className="text-brand">{t("campaign.titleAccent")}</span>
            {t("campaign.titleB")}
          </h2>
          <p className="mt-4 text-ink-soft">{t("campaign.body")}</p>
          <Button asChild variant="accent" size="lg" className="mt-6">
            <a href="#shop">{t("campaign.cta")}</a>
          </Button>
        </div>
      </section>
      </Reveal>

      {/* 03 / Good to know — the delivery, payment and refund facts
          (all confirmed, same values as the cart/checkout info). */}
      <section id="delivery" className="mt-12 scroll-mt-24">
        <Reveal>
          <Eyebrow index="03" label={t("info.eyebrow")} />
          <h2 className="mt-2 font-serif text-[clamp(34px,5vw,52px)] font-semibold leading-tight">
            {t("info.titleA")}
            <em className="italic text-brand">{t("info.titleAccent")}</em>
          </h2>
        </Reveal>
        <div className="mt-8 grid gap-8 md:grid-cols-3 md:divide-x md:divide-line">
          {infoColumns.map((c, i) => (
            <Reveal
              key={c.title}
              delay={i * 0.08}
              className="md:px-6 md:first:pl-0 md:last:pr-0"
            >
              <span className="flex size-[22px] items-center justify-center rounded-full bg-brand text-xs font-extrabold text-white">
                {i + 1}
              </span>
              <h3 className="mt-3 font-display text-[19px] font-bold">
                {c.title}
              </h3>
              <p className="mt-2 text-sm text-ink-soft">{c.body}</p>
              {c.extra && (
                <p className="mt-2 text-sm text-muted-foreground">{c.extra}</p>
              )}
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
