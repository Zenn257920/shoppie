"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { Minus, Plus } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import {
  formatKs,
  variantPrice,
  type ProductWithVariants,
  type VariantRow,
} from "@/lib/utils";
import { addToCart } from "@/store/cartSlice";
import { showErrorToast, showToast } from "@/store/uiSlice";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";

/**
 * Size / color picker + quantity + Add to Cart on the product page.
 *
 * Colours are ALWAYS visible (before a size is picked too). Once a size
 * is picked, each colour shows its state for that size — three states
 * that must never be confused:
 *   - made + in stock: enabled, "{color} ({stock} left)"
 *   - made but stock 0: disabled, "{color} · Out of stock"
 *   - not made in this size at all: disabled, "{color} · Not in this size"
 * Picking a size that makes the current colour invalid clears the
 * colour, and Add to cart stays disabled until a valid (in-stock)
 * variant is picked. A size with no in-stock variant at all is
 * disabled, as before.
 *
 * Selected size / color = black pill (DESIGN.md §13); the quantity
 * minus button is disabled at 1.
 *
 * `onSelectionChange` reports the picked variant (or null) so the
 * product page can show that variant's photo as the main image.
 */
export function VariantPicker({
  product,
  onSelectionChange,
  onAdded,
}: {
  product: ProductWithVariants;
  onSelectionChange?: (variant: VariantRow | null) => void;
  /** Called after a successful Add to cart (e.g. the QUICK ADD modal
   * closes itself). Not called for the guest → login redirect. */
  onAdded?: () => void;
}) {
  const { t } = useLanguage();
  const dispatch = useDispatch();
  const router = useRouter();
  const { data: session } = useSession();
  const sizes = useMemo(
    () => [...new Set(product.variants.map((v) => v.size))],
    [product],
  );
  const colors = useMemo(
    () => [...new Set(product.variants.map((v) => v.color))],
    [product],
  );
  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  /** The variant for one size+colour, or undefined when not made. */
  function variantFor(s: string, c: string): VariantRow | undefined {
    return product.variants.find((v) => v.size === s && v.color === c);
  }

  const selected =
    size && color ? variantFor(size, color) : undefined;

  // Report the picked variant upward (the product page's main image
  // follows it). The parent passes a stable callback, so this runs
  // only when the selection actually changes.
  useEffect(() => {
    onSelectionChange?.(selected ?? null);
  }, [selected, onSelectionChange]);

  const price = selected ? variantPrice(product, selected) : product.minPrice;

  /** Pick a size. A colour that is not purchasable in the new size
   * (not made, or out of stock) is cleared — Add to cart stays
   * disabled until a valid variant is picked again. */
  function handleSizePick(nextSize: string) {
    setSize(nextSize);
    if (color) {
      const v = variantFor(nextSize, color);
      if (!v || v.stock <= 0) setColor(null);
    }
  }

  function handleAdd() {
    // Buying needs an account — a guest tapping Add to cart gets an
    // error toast and is sent to /login, and comes back to this product
    // page after signing in (the item is NOT auto-added — they tap
    // Add to cart again). The cart itself is untouched.
    if (!session?.user) {
      dispatch(showErrorToast(t("toast.logInToShop")));
      router.push(`/login?next=${encodeURIComponent(`/products/${product.id}`)}`);
      return;
    }
    if (!selected || selected.stock <= 0) return;
    dispatch(
      addToCart({
        variantId: selected.id,
        productId: product.id,
        productName: product.name,
        size: selected.size,
        color: selected.color,
        price: variantPrice(product, selected),
        // The cart thumbnail follows the picked variant: its own photo
        // when it has one, else the product photo.
        imageUrl: selected.imageUrl ?? product.imageUrl,
        quantity,
      }),
    );
    dispatch(
      showToast(
        t("toast.addedToCart", {
          name: product.name,
          size: size ?? "",
          color: color ?? "",
        }),
      ),
    );
    onAdded?.();
  }

  return (
    <div className="mt-6 space-y-4">
      <div>
        <p className="mb-2 text-sm font-medium">{t("picker.size")}</p>
        <div className="flex flex-wrap gap-2">
          {sizes.map((s) => {
            const inStock = product.variants.some(
              (v) => v.size === s && v.stock > 0,
            );
            return (
              <Button
                key={s}
                type="button"
                size="sm"
                variant={size === s ? "default" : "secondary"}
                disabled={!inStock}
                aria-pressed={size === s}
                onClick={() => handleSizePick(s)}
              >
                {s}
              </Button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">{t("picker.color")}</p>
        <div className="flex flex-wrap gap-2">
          {colors.map((c) => {
            // Before a size is picked, every colour is simply
            // available to pick. After one is picked, each colour
            // shows what it is for THAT size.
            const v = size ? variantFor(size, c) : undefined;
            const outOfStock = !!size && !!v && v.stock <= 0;
            const notMade = !!size && !v;
            const disabled = outOfStock || notMade;
            const label = !size
              ? c
              : outOfStock
                ? t("picker.outOfStockSuffix", { color: c })
                : notMade
                  ? t("picker.notInSizeSuffix", { color: c })
                  : t("picker.leftSuffix", { color: c, stock: v!.stock });
            return (
              <Button
                key={c}
                type="button"
                size="sm"
                variant={color === c ? "default" : "secondary"}
                disabled={disabled}
                aria-pressed={color === c}
                aria-disabled={disabled}
                title={
                  outOfStock
                    ? t("picker.outOfStockTitle", { color: c, size })
                    : notMade
                      ? t("picker.notMadeTitle", { color: c, size })
                      : undefined
                }
                onClick={() => setColor(c)}
              >
                {label}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            disabled={quantity <= 1}
            aria-label={t("picker.decreaseQty")}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          >
            <Minus />
          </Button>
          <span className="w-6 text-center font-bold">{quantity}</span>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label={t("picker.increaseQty")}
            onClick={() =>
              setQuantity((q) =>
                Math.min(selected ? selected.stock : 99, q + 1),
              )
            }
          >
            <Plus />
          </Button>
        </div>
        <p className="text-xl font-bold">{formatKs(price * quantity)}</p>
      </div>

      <Button
        type="button"
        size="lg"
        className="w-full"
        onClick={handleAdd}
        disabled={!selected || selected.stock <= 0}
      >
        {!selected
          ? t("picker.choose")
          : selected.stock <= 0
            ? t("picker.outOfStock")
            : t("picker.addToCart")}
      </Button>
    </div>
  );
}
