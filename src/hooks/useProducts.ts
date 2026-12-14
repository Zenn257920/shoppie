import { useQuery } from "@tanstack/react-query";
import type { ProductWithVariants } from "@/lib/utils";

async function fetchProducts(): Promise<ProductWithVariants[]> {
  const res = await fetch("/api/products");
  if (!res.ok) throw new Error("Failed to load products");
  return res.json();
}

async function fetchProduct(id: string): Promise<ProductWithVariants> {
  const res = await fetch(`/api/products/${id}`);
  if (!res.ok) throw new Error("Product not found");
  return res.json();
}

/** All products + variants (server state — TanStack Query, not Redux).
 * staleTime 60s: navigating back / refocusing the window within a
 * minute reuses the cache instead of refetching /api/products. */
export function useProducts() {
  return useQuery({
    queryKey: ["products"],
    queryFn: fetchProducts,
    staleTime: 60_000,
  });
}

/** One product + its variants. */
export function useProduct(id: string) {
  return useQuery({
    queryKey: ["products", id],
    queryFn: () => fetchProduct(id),
    enabled: id.length > 0,
    staleTime: 60_000,
  });
}
