import { getCachedProducts } from "@/lib/shop-cache";
import { ShopHome } from "@/components/shop/ShopHome";
import { HeroGallery, type GallerySlot } from "@/components/shop/HeroGallery";
import { Button } from "@/components/ui/button";
import { formatKs } from "@/lib/utils";
import {
  DELIVERY_FEE_PER_ORDER_KYATS,
  OTHER_CITIES_ETA,
  OTHER_MAJOR_CITIES,
  YANGON_CITY_ETA,
  YANGON_CITY_TOWNSHIPS,
} from "@/lib/delivery-zones";

// force-dynamic stays (checked 2026-12-14, Batch 1): this page reads
// searchParams (?category=… from the footer links) per request, which
// opts the route out of static/ISR rendering — `revalidate` here would
// not cache per-category HTML and the initial filter would be lost.
// Product data itself is already cached for 3 minutes server-side
// (getCachedProducts in src/lib/shop-cache.ts), so the per-request
// render does not hit the database every time. ISR becomes safe only
// if the category moves client-side (useSearchParams in ShopHome).
// The storefront is public: guests can browse without an account
// (buying still needs one — see VariantPicker / checkout).
export const dynamic = "force-dynamic";

/** Small numbered eyebrow over a section title (DESIGN.md §22). */
function Eyebrow({ index, label }: { index: string; label: string }) {
  return (
    <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-muted-foreground">
      <span className="text-brand">{index}</span> / {label}
    </p>
  );
}

export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<{ category?: string | string[] }>;
}) {
  const products = await getCachedProducts();
  const params = await searchParams;
  const initialCategory =
    typeof params?.category === "string" ? params.category : "all";

  // Arc gallery slots: real product photos first, then pastel panels
  // for products without a photo yet — always 4 slots, like the demo.
  const withPhoto = products.filter((p) => p.imageUrl);
  const withoutPhoto = products.filter((p) => !p.imageUrl);
  const slots: GallerySlot[] = [
    ...withPhoto.map((p, i) => ({
      src: p.imageUrl as string,
      alt: p.name,
      name: p.name,
      pastelIndex: i,
    })),
    ...withoutPhoto.map((p, i) => ({
      src: null,
      alt: p.name,
      name: p.name,
      pastelIndex: withPhoto.length + i,
    })),
  ].slice(0, 4);
  const campaignImage = withPhoto[0];
  const deliveryAreas =
    YANGON_CITY_TOWNSHIPS.length + OTHER_MAJOR_CITIES.length;

  const stats = [
    { num: String(deliveryAreas), unit: "+", label: "Delivery areas" },
    {
      num: formatKs(DELIVERY_FEE_PER_ORDER_KYATS),
      unit: "",
      label: "Flat fee per order",
    },
    { num: "2", unit: " days", label: "Yangon delivery" },
    { num: "1", unit: " hr", label: "Payment proof check" },
  ];

  const infoColumns = [
    {
      title: "Delivery",
      body: `One flat fee of ${formatKs(DELIVERY_FEE_PER_ORDER_KYATS)} per order. Yangon arrives within 2 days; other big cities within a week.`,
      extra: `ပို့ခ တစ်အော်ဒါ ${formatKs(DELIVERY_FEE_PER_ORDER_KYATS)} · ရန်ကုန်မြို့တွင်း ${YANGON_CITY_ETA}၊ အခြားမြို့ကြီးများ ${OTHER_CITIES_ETA}`,
    },
    {
      title: "Payment",
      body: "Cash on delivery, KBZPay or WavePay. Uploaded payment proofs are verified within 1 hour.",
      extra: null,
    },
    {
      title: "If we can't deliver",
      body: "If your order can't be delivered, you get a full refund — no forms, no chasing.",
      extra: null,
    },
  ];

  return (
    <div>
      {/* Centred editorial hero (DESIGN.md §22): eyebrow, Playfair
          headline with the orange italic word, one subline, a black
          pill CTA + a text link, then the arc gallery of real product
          photos. The wordmark lives in the header already, so the
          hero does not repeat it. */}
      <section className="pb-10 pt-8 text-center sm:pt-12">
        <p className="flex items-center justify-center gap-3 text-xs font-extrabold uppercase tracking-[0.34em] text-muted-foreground">
          <span aria-hidden className="h-px w-10 bg-line" />
          The new collection
          <span aria-hidden className="h-px w-10 bg-line" />
        </p>
        <h1 className="mx-auto mt-4 max-w-3xl font-serif text-[clamp(46px,8.4vw,92px)] font-semibold leading-[1.04]">
          Discover your{" "}
          <em className="italic text-brand">style.</em>
        </h1>
        <p className="mx-auto mt-4 max-w-[560px] text-base text-ink-soft">
          Everyday clothes with a clean cut and honest prices — made to
          be worn on repeat, delivered across Myanmar.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <Button asChild size="lg" className="group">
            <a href="#shop">
              Shop the collection
              <span className="ml-1 flex size-9 items-center justify-center rounded-full bg-white text-ink transition-colors group-hover:bg-brand group-hover:text-white">
                →
              </span>
            </a>
          </Button>
          <a
            href="#categories"
            className="font-bold underline decoration-brand decoration-2 underline-offset-4"
          >
            Browse categories
          </a>
        </div>
        <HeroGallery slots={slots} />
      </section>

      {/* Stats band (Kestrel): hairline rules, four facts. Every value
          comes from the confirmed shop data — delivery areas and fee
          from delivery-zones.ts, proof check from the confirmed policy. */}
      <section
        aria-label="Shop facts"
        className="grid grid-cols-2 gap-y-6 border-y border-line py-6 md:grid-cols-4"
      >
        {stats.map((s) => (
          <div key={s.label} className="text-center">
            <p className="font-display text-[clamp(24px,3.4vw,34px)] font-extrabold leading-none">
              {s.num}
              {s.unit && <span className="text-brand">{s.unit}</span>}
            </p>
            <p className="mt-2 text-xs font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
              {s.label}
            </p>
          </div>
        ))}
      </section>

      <ShopHome products={products} initialCategory={initialCategory} />

      {/* Campaign split: one real product photo against a warm panel,
          Baloo 2 uppercase headline (the Kestrel display treatment —
          deliberately not Playfair here, DESIGN.md §22). */}
      <section className="mt-12 overflow-hidden rounded bg-panel md:grid md:grid-cols-2">
        <div className="relative min-h-[320px] md:min-h-[420px]">
          {campaignImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={campaignImage.imageUrl as string}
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
            The everyday edit · Campaign 01
          </p>
          <h2 className="mt-3 font-display text-[clamp(32px,4.6vw,52px)] font-extrabold uppercase leading-[1.05]">
            Fewer, <span className="text-brand">better</span> clothes.
          </h2>
          <p className="mt-4 text-ink-soft">
            No loud logos, no throwaway trends — just well-made pieces
            you&apos;ll reach for again and again.
          </p>
          <Button asChild variant="accent" size="lg" className="mt-6">
            <a href="#shop">Shop the collection →</a>
          </Button>
        </div>
      </section>

      {/* 03 / Good to know — the delivery, payment and refund facts
          (all confirmed, same values as the cart/checkout info). */}
      <section id="delivery" className="mt-12 scroll-mt-24">
        <Eyebrow index="03" label="Good to know" />
        <h2 className="mt-2 font-serif text-[clamp(34px,5vw,52px)] font-semibold leading-tight">
          Simple, <em className="italic text-brand">start to finish.</em>
        </h2>
        <div className="mt-8 grid gap-8 md:grid-cols-3 md:divide-x md:divide-line">
          {infoColumns.map((c, i) => (
            <div
              key={c.title}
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
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
