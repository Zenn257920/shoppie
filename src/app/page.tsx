import { getCachedProducts } from "@/lib/shop-cache";
import { ShopHome } from "@/components/shop/ShopHome";
import { HomeHero, HomeInfo } from "@/components/shop/HomeSections";

// force-dynamic: reads searchParams (?category=… footer links).
// Product data is cached 3 minutes server-side (shop-cache.ts).
// Storefront is public; buying needs an account.
export const dynamic = "force-dynamic";

export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<{ category?: string | string[] }>;
}) {
  const products = await getCachedProducts();
  const params = await searchParams;
  const initialCategory =
    typeof params?.category === "string" ? params.category : "all";

  return (
    <div>
      <HomeHero />
      <ShopHome products={products} initialCategory={initialCategory} />
      <HomeInfo />
    </div>
  );
}
