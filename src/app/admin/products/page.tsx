import { redirect } from "next/navigation";
import { getAdminProducts } from "@/lib/admin-cache";
import { requireAdmin } from "@/lib/require-admin";
import { AdminProductList } from "@/components/admin/AdminProductList";

export const dynamic = "force-dynamic";

/**
 * Admin products — list-first (redesign approved by Kaung 2026-12-14):
 * summary + search + product list only; Add/Edit open a slide-over
 * drawer. No form is rendered on the page itself.
 */
export default async function AdminProductsPage() {
  // Staff may only use Orders (2026-12-19) — send them there. The
  // layout already ensured admin-or-staff, so non-admin = staff.
  if (!(await requireAdmin())) redirect("/admin/orders");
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
