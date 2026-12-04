import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/lib/auth-client";
import type { OrderWithItems } from "@/lib/types";

async function fetchAdminOrders(): Promise<OrderWithItems[]> {
  const res = await fetch("/api/admin/orders");
  if (!res.ok) throw new Error("Failed to load orders");
  return res.json();
}

async function fetchMyOrders(): Promise<OrderWithItems[]> {
  const res = await fetch("/api/orders/mine");
  if (!res.ok) throw new Error("Failed to load orders");
  return res.json();
}

/** All orders, newest first (admin only — the API enforces it). */
export function useAdminOrders() {
  return useQuery({ queryKey: ["admin-orders"], queryFn: fetchAdminOrders, staleTime: 3 * 60 * 1000 });
}

/** The signed-in customer's own orders, newest first. Only enabled
 * once the session is known and the user is signed in — guests get
 * 401 from the API, and the page sends them to /login. */
export function useMyOrders() {
  const { data: session, isPending } = useSession();
  return useQuery({
    queryKey: ["my-orders", session?.user?.id],
    queryFn: fetchMyOrders,
    enabled: !isPending && !!session?.user,
    staleTime: 3 * 60 * 1000,
  });
}
