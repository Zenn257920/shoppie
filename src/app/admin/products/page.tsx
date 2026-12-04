import { getProductsWithVariants } from "@/lib/products";
import { AddProductForm } from "@/components/admin/AddProductForm";
import { AdminProductList } from "@/components/admin/AdminProductList";

export const dynamic = "force-dynamic";

/**
 * Admin product list with per-variant stock: add form on top, then the
 * list with an inline edit form and two-click delete per product.
 */
export default async function AdminProductsPage() {
  const products = await getProductsWithVariants();
  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">Products</h1>
      <AddProductForm />
      {products.length === 0 ? (
        <p className="text-muted-foreground">No products yet.</p>
      ) : (
        <AdminProductList products={products} />
      )}
    </div>
  );
}
