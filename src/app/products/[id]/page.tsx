import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getCachedProduct } from "@/lib/shop-cache";
import { formatKs } from "@/lib/utils";
import { VariantPicker } from "@/components/shop/VariantPicker";
import { productPastel } from "@/components/shop/ProductCard";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await getCurrentUser())) redirect("/login");
  const { id } = await params;
  const product = await getCachedProduct(id);
  if (!product) notFound();

  const price =
    product.minPrice === product.maxPrice
      ? formatKs(product.minPrice)
      : `${formatKs(product.minPrice)} – ${formatKs(product.maxPrice)}`;

  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-8">
      <div className={`flex aspect-[4/5] items-center justify-center overflow-hidden rounded-[20px] font-display text-6xl font-extrabold text-ink/40 ${productPastel(product.category, 0)}`}>
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-contain p-[10%]"
          />
        ) : (
          product.name.charAt(0)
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
        <VariantPicker product={product} />
      </div>
    </div>
  );
}
