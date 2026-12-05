"use client";

import { useCallback, useState } from "react";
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
import { VariantPicker } from "@/components/shop/VariantPicker";
import { productPastel } from "@/components/shop/ProductCard";
import { Badge } from "@/components/ui/badge";

/**
 * Product detail: the main image follows the picked variant.
 *
 * A variant's own photo wins when it has one; otherwise the product
 * photo shows — and while a colour is picked, a "နမူနာ ပုံ" badge +
 * caption say it is a sample photo, not that colour's own picture
 * (DESIGN.md §17). With no colour picked yet, the product photo shows
 * as-is, no badge.
 */
export function ProductDetail({ product }: { product: ProductWithVariants }) {
  const [selectedVariant, setSelectedVariant] = useState<VariantRow | null>(
    null,
  );
  const handleSelectionChange = useCallback(
    (variant: VariantRow | null) => {
      setSelectedVariant(variant);
    },
    [],
  );

  const displayImage = selectedVariant?.imageUrl ?? product.imageUrl;
  // A colour is picked but that variant has no photo of its own — what
  // shows is a fallback, so say so clearly.
  const showingSample = !!selectedVariant && !selectedVariant.imageUrl;

  const price =
    product.minPrice === product.maxPrice
      ? formatKs(product.minPrice)
      : `${formatKs(product.minPrice)} – ${formatKs(product.maxPrice)}`;

  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-8">
      <div>
        <div
          className={`relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-[20px] font-display text-6xl font-extrabold text-ink/40 ${productPastel(product.category, 0)}`}
        >
          {displayImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={displayImage}
              alt={
                selectedVariant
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
        {showingSample && (
          <p className="mt-2 text-sm text-muted-foreground">
            ဒီပုံက နမူနာပါ — {selectedVariant?.color} အရောင်ရဲ့ ပုံအစစ်
            မဟုတ်ပါ။
          </p>
        )}
      </div>
      <div>
        <div className="flex items-start gap-2">
          <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em]">{product.name}</h1>
          {product.isSample && <Badge className="shrink-0">နမူနာ</Badge>}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{product.category}</p>
        <p className="mt-3 font-display text-xl font-extrabold">{price}</p>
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
