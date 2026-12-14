"use client";

import { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Share2 } from "lucide-react";
import {
  formatKs,
  type ProductWithVariants,
  type VariantRow,
} from "@/lib/utils";
import {
  DELIVERY_FEE_PER_ORDER_KYATS,
  OTHER_CITIES_ETA,
  YANGON_CITY_ETA,
} from "@/lib/delivery-zones";
import { SHOP_NAME, SHOP_URL } from "@/lib/constants";
import { showErrorToast, showToast } from "@/store/uiSlice";
import { VariantPicker } from "@/components/shop/VariantPicker";
import { ProductCard, productPastel } from "@/components/shop/ProductCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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
          text: `${product.name} — ${price} at ${SHOP_NAME}`,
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
      dispatch(showToast("Link copied"));
    } catch {
      dispatch(showErrorToast("Could not copy the link"));
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-8">
      <div>
        <div
          className={`relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded font-display text-6xl font-extrabold text-ink/40 ${productPastel(product.category, 0)}`}
        >
          {displayImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={displayImage}
              alt={
                !manualImage && selectedVariant
                  ? `${product.name} (${selectedVariant.color})`
                  : product.name
              }
              className="h-full w-full object-contain p-[10%]"
            />
          ) : (
            product.name.charAt(0)
          )}
          {showingSample && (
            <Badge className="absolute left-3 top-3">နမူနာ ပုံ</Badge>
          )}
        </div>
        {thumbnailImages.length > 1 && (
          <div
            className="mt-3 flex gap-2 overflow-x-auto pb-1"
            role="group"
            aria-label={`${product.name} photos`}
          >
            {thumbnailImages.map((url, index) => {
              const isActive = displayImage === url;
              return (
                <button
                  key={url}
                  type="button"
                  onClick={() => setManualImage(url)}
                  aria-label={`Show photo ${index + 1} of ${thumbnailImages.length} for ${product.name}`}
                  aria-pressed={isActive}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-20 sm:w-20 ${productPastel(product.category, 0)} ${
                    isActive
                      ? "border-ink"
                      : "border-line hover:border-ink/50"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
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
            ဒီပုံက နမူနာပါ — {selectedVariant?.color} အရောင်ရဲ့ ပုံအစစ်
            မဟုတ်ပါ။
          </p>
        )}
      </div>
      <div>
        <div className="flex items-start gap-2">
          <h1 className="font-serif text-2xl font-semibold">{product.name}</h1>
          {product.isSample && <Badge className="shrink-0">နမူနာ</Badge>}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{product.category}</p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="font-display text-xl font-extrabold">{price}</p>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={handleShare}
            aria-label={`Share ${product.name}`}
            className="shrink-0 border-[1.5px] border-ink"
          >
            <Share2 />
            Share
          </Button>
        </div>
        {product.description && (
          <p className="mt-3 text-muted-foreground">{product.description}</p>
        )}
        <p className="mt-2 text-sm text-muted-foreground">
          {product.totalStock > 0
            ? `${product.totalStock} in stock`
            : "Out of stock"}
        </p>
        {/* Delivery fee + ETA, before checkout (DESIGN.md §19): the
            fee is per order, never per item. No zone is picked on a
            product page yet, so both ETAs are shown roughly — never a
            promise for an unlisted area. */}
        <p className="mt-2 text-sm text-muted-foreground">
          ပို့ခ တစ်အော်ဒါ {formatKs(DELIVERY_FEE_PER_ORDER_KYATS)} ·{" "}
          ရန်ကုန်မြို့တွင်း {YANGON_CITY_ETA}၊ အခြားမြို့ကြီးများ{" "}
          {OTHER_CITIES_ETA}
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
    <section className="mt-14" aria-label="Related products">
      <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-muted-foreground">
        <span className="text-brand">01</span> / Keep browsing
      </p>
      <h2 className="mt-2 font-serif text-[clamp(28px,4vw,40px)] font-semibold leading-tight">
        You may also <em className="italic text-brand">like.</em>
      </h2>
      <div className="mt-6 grid grid-cols-2 gap-x-[26px] gap-y-[18px] md:grid-cols-3 lg:grid-cols-4">
        {products.map((p, index) => (
          <ProductCard
            key={p.id}
            product={p}
            index={index}
            isSaved={savedIds.includes(p.id)}
            onToggleSave={() => toggleSave(p.id)}
          />
        ))}
      </div>
    </section>
  );
}
