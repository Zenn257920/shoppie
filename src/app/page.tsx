import { getProductsWithVariants } from "@/lib/products";
import { ShopHome } from "@/components/shop/ShopHome";

// Live data on every request — no stale product list / stock.
export const dynamic = "force-dynamic";

export default async function Home() {
  const products = await getProductsWithVariants();
  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Shop clothes</h1>
      <p className="mb-6 text-muted-foreground">
        Order online — pay by Cash on Delivery, KBZPay or WavePay.
      </p>
      <ShopHome products={products} />
    </div>
  );
}
