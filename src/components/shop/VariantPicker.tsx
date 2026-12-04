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

/**
 * Size / color picker + quantity + Add to Cart on the product page.
 * Only in-stock combinations are selectable.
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
}: {
  product: ProductWithVariants;
  onSelectionChange?: (variant: VariantRow | null) => void;
}) {
  const dispatch = useDispatch();
  const router = useRouter();
  const { data: session } = useSession();
  const sizes = useMemo(
    () => [...new Set(product.variants.map((v) => v.size))],
    [product],
  );
  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  const colorsForSize = useMemo(() => {
    if (!size) return [];
    return product.variants.filter((v) => v.size === size && v.stock > 0);
  }, [product, size]);

  const selected =
    size && color
      ? product.variants.find((v) => v.size === size && v.color === color)
      : undefined;

  // Report the picked variant upward (the product page's main image
  // follows it). The parent passes a stable callback, so this runs
  // only when the selection actually changes.
  useEffect(() => {
    onSelectionChange?.(selected ?? null);
  }, [selected, onSelectionChange]);

  const price = selected ? variantPrice(product, selected) : product.minPrice;

  function handleAdd() {
    // Buying needs an account — a guest tapping Add to cart gets an
    // error toast and is sent to /login, and comes back to this product
    // page after signing in (the item is NOT auto-added — they tap
    // Add to cart again). The cart itself is untouched.
    if (!session?.user) {
      dispatch(showErrorToast("Please log in to shop"));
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
    dispatch(showToast(`${product.name} (${size}, ${color}) added to cart`));
  }

  return (
    <div className="mt-6 space-y-4">
      <div>
        <p className="mb-2 text-sm font-medium">Size</p>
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
                onClick={() => {
                  setSize(s);
                  setColor(null);
                }}
              >
                {s}
              </Button>
            );
          })}
        </div>
      </div>

      {size && (
        <div>
          <p className="mb-2 text-sm font-medium">Color</p>
          <div className="flex flex-wrap gap-2">
            {colorsForSize.map((v) => (
              <Button
                key={v.color}
                type="button"
                size="sm"
                variant={color === v.color ? "default" : "secondary"}
                aria-pressed={color === v.color}
                onClick={() => setColor(v.color)}
              >
                {v.color} ({v.stock} left)
              </Button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            disabled={quantity <= 1}
            aria-label="Decrease quantity"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          >
            <Minus />
          </Button>
          <span className="w-6 text-center font-bold">{quantity}</span>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label="Increase quantity"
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
          ? "Choose size and color"
          : selected.stock <= 0
            ? "Out of stock"
            : "Add to cart"}
      </Button>
    </div>
  );
}
