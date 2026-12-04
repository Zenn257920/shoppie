import { getCachedProducts } from "@/lib/shop-cache";
import { ShopHome } from "@/components/shop/ShopHome";
import { Button } from "@/components/ui/button";

// Live data on every request — no stale product list / stock.
// The storefront is public: guests can browse without an account
// (buying still needs one — see VariantPicker / checkout).
export const dynamic = "force-dynamic";

export default async function Home() {
  const products = await getCachedProducts();
  return (
    <div>
      {/* Compact hero (DESIGN.md §13): one line about the shop + one
          "Browse products" CTA that scrolls to the product list. The
          wordmark lives in the header already, and the payment methods
          are covered by the delivery/payment info on cart + checkout —
          so the hero stays short and the first product's name + price
          are visible without scrolling on a 390px phone. */}
      <section className="mb-5 rounded-[20px] bg-lemon px-6 py-5 sm:px-8">
        <p className="max-w-md text-base text-ink/80">
          Everyday clothes, picked with care — order online and pay when
          it arrives at your door.
        </p>
        <Button asChild className="mt-3">
          <a href="#products">Browse products</a>
        </Button>
      </section>
      <ShopHome products={products} />
    </div>
  );
}
