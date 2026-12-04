import { getCachedProducts } from "@/lib/shop-cache";
import { ShopHome } from "@/components/shop/ShopHome";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

// Live data on every request — no stale product list / stock.
export const dynamic = "force-dynamic";

export default async function Home() {
  if (!(await getCurrentUser())) redirect("/login");
  const products = await getCachedProducts();
  return (
    <div>
      <section className="mb-8 rounded-[20px] bg-lemon px-6 py-8 sm:px-10 sm:py-10">
        <h1 className="font-display text-4xl font-extrabold lowercase tracking-[-0.02em] sm:text-5xl">
          shoppie
        </h1>
        <p className="mt-2 max-w-md text-base text-ink/80">
          Everyday clothes, picked with care — order online and pay when
          it arrives at your door.
        </p>
        <Button asChild size="lg" className="mt-5">
          <a href="#products">Shop now</a>
        </Button>
        <p className="mt-4 text-sm font-bold text-ink/70">
          Cash on Delivery · KBZPay · WavePay
        </p>
      </section>
      <ShopHome products={products} />
    </div>
  );
}
