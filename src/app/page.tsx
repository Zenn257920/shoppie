import { getCachedProducts } from "@/lib/shop-cache";
import { ShopHome } from "@/components/shop/ShopHome";
import { type GallerySlot } from "@/components/shop/HeroGallery";
import {
  HomeCampaignInfo,
  HomeHero,
} from "@/components/shop/HomeSections";
import {
  OTHER_MAJOR_CITIES,
  YANGON_CITY_TOWNSHIPS,
} from "@/lib/delivery-zones";

// force-dynamic stays (checked 2026-12-14, Batch 1): this page reads
// searchParams (?category=… from the footer links) per request, which
// opts the route out of static/ISR rendering — `revalidate` here would
// not cache per-category HTML and the initial filter would be lost.
// Product data itself is already cached for 3 minutes server-side
// (getCachedProducts in src/lib/shop-cache.ts), so the per-request
// render does not hit the database every time. ISR becomes safe only
// if the category moves client-side (useSearchParams in ShopHome).
// The storefront is public: guests can browse without an account
// (buying still needs one — see VariantPicker / checkout).
// Copy-bearing sections live in HomeSections (client) so they can
// use t() for the EN/မြန်မာ toggle; this page stays server-side and
// only passes plain data down.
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

  // Arc gallery slots: real product photos first, then pastel panels
  // for products without a photo yet — always 4 slots, like the demo.
  const withPhoto = products.filter((p) => p.imageUrl);
  const withoutPhoto = products.filter((p) => !p.imageUrl);
  const slots: GallerySlot[] = [
    ...withPhoto.map((p, i) => ({
      src: p.imageUrl as string,
      alt: p.name,
      name: p.name,
      pastelIndex: i,
    })),
    ...withoutPhoto.map((p, i) => ({
      src: null,
      alt: p.name,
      name: p.name,
      pastelIndex: withPhoto.length + i,
    })),
  ].slice(0, 4);
  const campaign = withPhoto[0];
  const deliveryAreas =
    YANGON_CITY_TOWNSHIPS.length + OTHER_MAJOR_CITIES.length;

  return (
    <div>
      <HomeHero slots={slots} deliveryAreas={deliveryAreas} />
      <ShopHome products={products} initialCategory={initialCategory} />
      <HomeCampaignInfo
        campaignImage={
          campaign
            ? { imageUrl: campaign.imageUrl as string, name: campaign.name }
            : null
        }
      />
    </div>
  );
}
