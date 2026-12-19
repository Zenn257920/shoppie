"use client";

import { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Share2 } from "lucide-react";
import {
  formatKs,
  type ProductWithVariants,
  type VariantRow,
} from "@/lib/utils";
import { DELIVERY_FEE_PER_ORDER_KYATS } from "@/lib/delivery-zones";
import { SHOP_NAME, SHOP_URL } from "@/lib/constants";
import { showErrorToast, showToast } from "@/store/uiSlice";
import { VariantPicker } from "@/components/shop/VariantPicker";
import { ProductCard, productPastel } from "@/components/shop/ProductCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";
import { AnimatePresence, motion } from "framer-motion";
import { EASE, Reveal } from "./motion";

/**
 * Product detail: the main image follows the picked variant.
 *
 * A variant's own photo wins when it has one; otherwise the product
 * photo shows — and while a colour is picked, a "နမူနာ ပုံ" badge +
 * caption say it is a sample photo, not that colour's own picture
 * (DESIGN.md §17). With no colour picked yet, the product photo shows
 * as-is, no badge.
 *
 * Gallery: when the product has extra photos, a thumbnail row (main
 * photo first, then gallery photos, deduped) sits under the main
 * image. Tapping a thumbnail overrides the main image until the
 * variant selection changes, which clears the override and returns
 * to the variant-photo rule above. The sample badge/caption only
 * show in that fallback case — never for a manually picked
 * thumbnail. No gallery = exactly the single-image rendering.
 */
export function ProductDetail({ product }: { product: ProductWithVariants }) {
  const { t } = useLanguage();
  const dispatch = useDispatch();
  const [selectedVariant, setSelectedVariant] = useState<VariantRow | null>(
    null,
  );
  /** Thumbnail the customer tapped — overrides the main image until
   * the variant selection changes (see handleSelectionChange). */
  const [manualImage, setManualImage] = useState<string | null>(null);
  const handleSelectionChange = useCallback(
    (variant: VariantRow | null) => {
      setSelectedVariant(variant);
      // A new variant pick takes over the main image again.
      setManualImage(null);
    },
    [],
  );

  // Thumbnail list: main photo first, then gallery photos, deduped.
  const thumbnailImages = [
    ...new Set(
      [
        product.imageUrl,
        // ?? [] guards a stale cached product from before the gallery
        // existed (unstable_cache entry without the field).
        ...(product.galleryImages ?? []).map((image) => image.url),
      ].filter((url): url is string => !!url),
    ),
  ];

  const displayImage =
    manualImage ?? selectedVariant?.imageUrl ?? product.imageUrl;
  // A colour is picked but that variant has no photo of its own — what
  // shows is a fallback, so say so clearly. A manually picked
  // thumbnail is the customer's own choice, never labelled sample.
  const showingSample =
    !manualImage && !!selectedVariant && !selectedVariant.imageUrl;

  const price =
    product.minPrice === product.maxPrice
      ? formatKs(product.minPrice)
      : `${formatKs(product.minPrice)} – ${formatKs(product.maxPrice)}`;

  /**
   * Share this product: the native share sheet where the browser has
   * one (phones — Messenger / Viber / …), otherwise copy the canonical
   * product link and say so with the usual toast. Dismissing the share
   * sheet (AbortError) is not an error and stays silent; a share sheet
   * that fails for any other reason falls through to copy-link.
   */
  async function handleShare() {
    const url = `${SHOP_URL}/products/${product.id}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: t("detail.shareText", {
            name: product.name,
            price,
            shop: SHOP_NAME,
          }),
          url,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        // Fall through to copy-link below.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      dispatch(showToast(t("toast.linkCopied")));
    } catch {
      dispatch(showErrorToast(t("toast.linkCopyFailed")));
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-8">
      <div>
        <div
          className={`relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded font-display text-6xl font-extrabold text-ink/40 ${productPastel(product.category, 0)}`}
        >
          {displayImage ? (
            // Crossfade on thumbnail / variant change (DESIGN.md
            // §27): absolute inset inside the fixed aspect box, so
            // the swap never shifts layout.
            <AnimatePresence mode="wait" initial={false}>
              <motion.img
                key={displayImage}
                src={displayImage}
                alt={
                  !manualImage && selectedVariant
                    ? `${product.name} (${selectedVariant.color})`
                    : product.name
                }
                initial={{ opacity: 0, scale: 1.015 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="absolute inset-0 h-full w-full object-contain p-[10%]"
              />
            </AnimatePresence>
          ) : (
            product.name.charAt(0)
          )}
          {showingSample && (
            <Badge className="absolute left-3 top-3">{t("detail.samplePhoto")}</Badge>
          )}
        </div>
        {thumbnailImages.length > 1 && (
          <div
            className="mt-3 flex gap-2 overflow-x-auto pb-1"
            role="group"
            aria-label={t("detail.photosAria", { name: product.name })}
          >
            {thumbnailImages.map((url, index) => {
              const isActive = displayImage === url;
              return (
                <button
                  key={url}
                  type="button"
                  onClick={() => setManualImage(url)}
                  aria-label={t("detail.showPhotoAria", {
                    index: index + 1,
                    total: thumbnailImages.length,
                    name: product.name,
                  })}
                  aria-pressed={isActive}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded border-2 transition-[color,border-color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-20 sm:w-20 ${productPastel(product.category, 0)} ${
                    isActive
                      ? "border-ink"
                      : "border-line hover:border-ink/50"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    loading="lazy"
                    decoding="async"
                    src={url}
                    alt=""
                    className="h-full w-full object-contain p-[10%]"
                  />
                </button>
              );
            })}
          </div>
        )}
        {showingSample && (
          <p className="mt-2 text-sm text-muted-foreground">
            {t("detail.sampleCaption", {
              color: selectedVariant?.color ?? "",
            })}
          </p>
        )}
      </div>
      <div>
        <div className="flex items-start gap-2">
          <h1 className="font-serif text-2xl font-semibold">{product.name}</h1>
          {product.isSample && (
            <Badge className="shrink-0">{t("card.sample")}</Badge>
          )}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{product.category}</p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="font-display text-xl font-extrabold">{price}</p>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={handleShare}
            aria-label={t("detail.shareAria", { name: product.name })}
            className="shrink-0 border-[1.5px] border-ink"
          >
            <Share2 />
            {t("detail.share")}
          </Button>
        </div>
        {product.description && (
          <p className="mt-3 text-muted-foreground">{product.description}</p>
        )}
        <p className="mt-2 text-sm text-muted-foreground">
          {product.totalStock > 0
            ? t("detail.inStock", { count: product.totalStock })
            : t("detail.outOfStock")}
        </p>
        {/* Delivery fee + ETA, before checkout (DESIGN.md §19): the
            fee is per order, never per item. No zone is picked on a
            product page yet, so both ETAs are shown roughly — never a
            promise for an unlisted area. */}
        <p className="mt-2 text-sm text-muted-foreground">
          {t("detail.deliveryLine", {
            fee: formatKs(DELIVERY_FEE_PER_ORDER_KYATS),
            yangonEta: t("delivery.etaYangon"),
            otherEta: t("delivery.etaOther"),
          })}
        </p>
        <VariantPicker
          product={product}
          onSelectionChange={handleSelectionChange}
        />
      </div>
    </div>
  );
}

/** Same localStorage key as the SAVE toggle on the home grid
 * (ShopHome.tsx) — saving here and there is one shared list. */
const SAVED_KEY = "shoppie:saved:v1";

function readSaved(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

/**
 * "You may also like" under the product detail: the same ProductCard
 * tiles as the home grid (QUICK ADD + SAVE included), under the
 * numbered-eyebrow + serif-title section pattern (DESIGN.md §22).
 * Which products appear — same category first, current product
 * excluded, capped — is decided by the server page; this component
 * only renders them and owns the SAVE toggle state. Renders nothing
 * when there is nothing related to show.
 */
export function RelatedProducts({
  products,
}: {
  products: ProductWithVariants[];
}) {
  const { t } = useLanguage();
  const [savedIds, setSavedIds] = useState<string[]>([]);

  // Saved ids live in localStorage only — read after mount so the
  // server-rendered HTML and the first client render agree.
  useEffect(() => {
    setSavedIds(readSaved());
  }, []);

  function toggleSave(productId: string) {
    setSavedIds((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      try {
        window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      } catch {
        // Private mode / full storage: the toggle still works for
        // this visit, it just won't persist.
      }
      return next;
    });
  }

  if (products.length === 0) return null;

  return (
    <section className="mt-14" aria-label={t("related.aria")}>
      <Reveal>
        <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-muted-foreground">
          <span className="text-brand">01</span> / {t("related.eyebrow")}
        </p>
        <h2 className="mt-2 font-serif text-[clamp(28px,4vw,40px)] font-semibold leading-tight">
          {t("related.titleA")}
          <em className="italic text-brand">{t("related.titleAccent")}</em>
        </h2>
      </Reveal>
      <div className="mt-6 grid grid-cols-2 gap-x-[26px] gap-y-[18px] md:grid-cols-3 lg:grid-cols-4">
        {products.map((p, index) => (
          <Reveal key={p.id} delay={(index % 4) * 0.06} className="h-full">
            <ProductCard
              product={p}
              index={index}
              isSaved={savedIds.includes(p.id)}
              onToggleSave={() => toggleSave(p.id)}
            />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
