import { notFound } from "next/navigation";
import { getProductById } from "@/lib/products";
import { formatKs } from "@/lib/utils";
import { VariantPicker } from "@/components/shop/VariantPicker";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) notFound();

  const price =
    product.minPrice === product.maxPrice
      ? formatKs(product.minPrice)
      : `${formatKs(product.minPrice)} – ${formatKs(product.maxPrice)}`;

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div className="flex h-80 items-center justify-center rounded-xl bg-gray-100 text-6xl font-bold text-gray-300">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full rounded-xl object-cover"
          />
        ) : (
          product.name.charAt(0)
        )}
      </div>
      <div>
        <div className="flex items-start gap-2">
          <h1 className="text-2xl font-bold">{product.name}</h1>
          {product.isSample && (
            <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
              နမူနာ
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-gray-500">{product.category}</p>
        <p className="mt-3 text-xl font-semibold">{price}</p>
        {product.description && (
          <p className="mt-3 text-gray-700">{product.description}</p>
        )}
        <p className="mt-2 text-sm text-gray-500">
          {product.totalStock > 0
            ? `${product.totalStock} in stock`
            : "Out of stock"}
        </p>
        <VariantPicker product={product} />
      </div>
    </div>
  );
}
