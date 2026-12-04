import { useQuery } from "@tanstack/react-query";
import type { OrderWithItems } from "@/lib/types";

async function fetchAdminOrders(): Promise<OrderWithItems[]> {
  const res = await fetch("/api/admin/orders");
  if (!res.ok) throw new Error("Failed to load orders");
  return res.json();
}

async function fetchOrdersByPhone(phone: string): Promise<OrderWithItems[]> {
  const res = await fetch(
    `/api/orders/track?phone=${encodeURIComponent(phone)}`,
  );
  if (!res.ok) throw new Error("Failed to load orders");
  return res.json();
}

/** All orders, newest first (admin only — the API enforces it). */
export function useAdminOrders() {
  return useQuery({ queryKey: ["admin-orders"], queryFn: fetchAdminOrders });
}

/** Orders for one phone number (guest order tracking, no login needed). */
export function useOrdersByPhone(phone: string) {
  return useQuery({
    queryKey: ["orders-by-phone", phone],
    queryFn: () => fetchOrdersByPhone(phone),
    enabled: phone.trim().length > 0,
  });
}
