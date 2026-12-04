import Link from "next/link";
import { formatKs, type ProductWithVariants } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export const pastels = ["bg-lemon", "bg-blueberry", "bg-pistachio", "bg-strawberry", "bg-apricot"];
export function productPastel(category: string, index: number) {
  const key = category.toLowerCase();
  if (key.includes("t-shirt") || key.includes("tee")) return pastels[0];
  if (key.includes("shirt")) return pastels[1];
  if (key.includes("pant")) return pastels[2];
  if (key.includes("dress")) return pastels[3];
  if (key.includes("kid")) return pastels[4];
  return pastels[index % pastels.length];
}

/** One product tile on the shop home page. */
export function ProductCard({ product, index = 0 }: { product: ProductWithVariants; index?: number }) {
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
      className="block transition-transform duration-200 hover:-translate-y-1 hover:rotate-[-1.5deg]"
    >
      <div className={`flex aspect-[4/5] items-center justify-center overflow-hidden rounded-[20px] ${productPastel(product.category, index)}`}>
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-contain p-[10%]"
          />
        ) : (
          <span className="font-display text-6xl font-extrabold text-ink/40">{product.name.charAt(0)}</span>
        )}
      </div>
      <div className="pt-3">
        {/* Mobile: the card is ~156px wide, so the name truncates with an
            ellipsis and the price stays on the same line (no wrap, no
            overflow). Desktop keeps the same one-line layout. */}
        <div className="flex items-start justify-between gap-2 text-sm text-ink">
          <h3 title={product.name} className="min-w-0 flex-1 truncate font-display font-bold leading-tight">{product.name}</h3>
          <span className="max-w-[60%] shrink-0 truncate whitespace-nowrap font-display font-extrabold" aria-label={soldOut ? "Sold out" : price} title={soldOut ? "Sold out" : price}>
            {soldOut ? "Sold out" : product.minPrice === product.maxPrice ? price : <><span className="sm:hidden">From {formatKs(product.minPrice)}</span><span className="hidden sm:inline">{price}</span></>}
          </span>
        </div>
        {/* Sizes/colours truncate with an ellipsis; the နမူနာ badge is
            a separate flex item with a gap, so it never touches the
            text or wraps onto a second line (it used to sit inside
            this <p> and glued itself to the last colour). */}
        <div className="mt-1 flex items-center gap-1.5 text-[13px] text-muted-foreground">
          <p className="min-w-0 flex-1 truncate">
            {sizes} · {colors}
          </p>
          {product.isSample && <Badge className="shrink-0">နမူနာ</Badge>}
        </div>
      </div>
    </Link>
  );
}
