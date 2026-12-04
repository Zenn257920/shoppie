import { getProductsWithVariants } from "@/lib/products";
import { formatKs, variantPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * Admin product list with per-variant stock.
 * TODO(admin-products): add / edit product forms (name, price, sizes,
 * colors, stock) — list first, forms next.
 */
export default async function AdminProductsPage() {
  const products = await getProductsWithVariants();
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Products</h1>
      {products.length === 0 ? (
        <p className="text-muted-foreground">No products yet.</p>
      ) : (
        <ul className="space-y-4">
          {products.map((p) => (
            <li key={p.id} className="rounded-[20px] border border-ink/10 bg-white p-4">
              <div className="flex justify-between gap-2">
                <p className="font-medium">
                  {p.name} · {p.category}
                  {p.isSample && (
                    <span className="ml-2 rounded-full bg-cream px-2 py-0.5 text-xs text-ink">
                      နမူနာ
                    </span>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">
                  {p.totalStock} in stock
                </p>
              </div>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {p.variants.map((v) => (
                  <li key={v.id}>
                    {v.size} · {v.color} — {formatKs(variantPrice(p, v))} ·{" "}
                    stock {v.stock}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
