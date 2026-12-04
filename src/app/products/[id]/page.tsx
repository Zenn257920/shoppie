import { notFound } from "next/navigation";
import { getCachedProduct } from "@/lib/shop-cache";
import { ProductDetail } from "@/components/shop/ProductDetail";

export const dynamic = "force-dynamic";

// Public: guests can view product detail without an account
// (buying still needs one — see VariantPicker).
export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getCachedProduct(id);
  if (!product) notFound();

  return <ProductDetail product={product} />;
}
