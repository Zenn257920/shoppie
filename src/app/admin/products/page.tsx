import { getAdminProducts } from "@/lib/admin-cache";
import { AdminProductList } from "@/components/admin/AdminProductList";

export const dynamic = "force-dynamic";

/**
 * Admin products — list-first (redesign approved by Kaung 2026-12-14):
 * summary + search + product list only; Add/Edit open a slide-over
 * drawer. No form is rendered on the page itself.
 */
export default async function AdminProductsPage() {
  const products = await getAdminProducts();
  return (
    <div>
      <h1 className="mb-3.5 font-display text-2xl font-extrabold tracking-[-0.02em]">
        Products
      </h1>
      <AdminProductList products={products} />
    </div>
  );
}
