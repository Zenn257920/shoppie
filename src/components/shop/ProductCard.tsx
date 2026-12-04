import Link from "next/link";
import { formatKs, type ProductWithVariants } from "@/lib/utils";

/** One product tile on the shop home page. */
export function ProductCard({ product }: { product: ProductWithVariants }) {
  const price =
    product.minPrice === product.maxPrice
      ? formatKs(product.minPrice)
      : `${formatKs(product.minPrice)} – ${formatKs(product.maxPrice)}`;
  const soldOut = product.totalStock <= 0;
  const sizes = [...new Set(product.variants.map((v) => v.size))].join(", ");
  const colors = [...new Set(product.variants.map((v) => v.color))].join(", ");

  return (
    <Link
      href={`/products/${product.id}`}
      className="block overflow-hidden rounded-xl border bg-white transition hover:shadow-md"
    >
      <div className="flex h-40 items-center justify-center bg-gray-100 text-4xl font-bold text-gray-300">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        ) : (
          product.name.charAt(0)
        )}
      </div>
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-medium">{product.name}</h3>
          {product.isSample && (
            <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
              နမူနာ
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-gray-600">
          {sizes} · {colors}
        </p>
        <p className="mt-2 font-semibold">{soldOut ? "Sold out" : price}</p>
      </div>
    </Link>
  );
}
