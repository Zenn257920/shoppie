"use client";

import { useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { formatKs, variantPrice, type ProductWithVariants } from "@/lib/utils";
import { addToCart } from "@/store/cartSlice";
import { showToast } from "@/store/uiSlice";

/**
 * Size / color picker + quantity + Add to Cart on the product page.
 * Only in-stock combinations are selectable.
 */
export function VariantPicker({ product }: { product: ProductWithVariants }) {
  const dispatch = useDispatch();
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

  const price = selected ? variantPrice(product, selected) : product.minPrice;

  function handleAdd() {
    if (!selected || selected.stock <= 0) return;
    dispatch(
      addToCart({
        variantId: selected.id,
        productId: product.id,
        productName: product.name,
        size: selected.size,
        color: selected.color,
        price: variantPrice(product, selected),
        imageUrl: product.imageUrl,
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
              <button
                key={s}
                type="button"
                disabled={!inStock}
                onClick={() => {
                  setSize(s);
                  setColor(null);
                }}
                className={`rounded-full border border-ink/15 px-4 py-2 text-sm ${
                  size === s
                    ? "border-ink bg-ink text-cream"
                    : "bg-white hover:border-ink"
                } disabled:opacity-40`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </div>

      {size && (
        <div>
          <p className="mb-2 text-sm font-medium">Color</p>
          <div className="flex flex-wrap gap-2">
            {colorsForSize.map((v) => (
              <button
                key={v.color}
                type="button"
                onClick={() => setColor(v.color)}
                className={`rounded-full border border-ink/15 px-4 py-2 text-sm ${
                  color === v.color
                    ? "border-ink bg-ink text-cream"
                    : "bg-white hover:border-ink"
                }`}
              >
                {v.color} ({v.stock} left)
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="rounded-xl border border-ink/15 bg-white px-3 py-2"
          >
            −
          </button>
          <span className="w-6 text-center">{quantity}</span>
          <button
            type="button"
            onClick={() =>
              setQuantity((q) =>
                Math.min(selected ? selected.stock : 99, q + 1),
              )
            }
            className="rounded-xl border border-ink/15 bg-white px-3 py-2"
          >
            +
          </button>
        </div>
        <p className="text-xl font-bold">{formatKs(price * quantity)}</p>
      </div>

      <button
        type="button"
        onClick={handleAdd}
        disabled={!selected || selected.stock <= 0}
        className="w-full rounded-full bg-ink px-4 py-3 font-medium text-cream disabled:opacity-40"
      >
        {!selected
          ? "Choose size and color"
          : selected.stock <= 0
            ? "Out of stock"
            : "Add to cart"}
      </button>
    </div>
  );
}
