import Link from "next/link";

/** Admin section navigation. */
export function AdminNav() {
  return (
    <nav className="mb-6 flex gap-4 border-b pb-3 text-sm">
      <Link href="/admin" className="hover:underline">
        Dashboard
      </Link>
      <Link href="/admin/products" className="hover:underline">
        Products
      </Link>
      <Link href="/admin/orders" className="hover:underline">
        Orders
      </Link>
      <Link href="/" className="ml-auto hover:underline">
        ← Back to shop
      </Link>
    </nav>
  );
}
