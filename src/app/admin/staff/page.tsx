import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/require-admin";
import { StaffAdmin } from "@/components/admin/StaffAdmin";

export const dynamic = "force-dynamic";

/**
 * Admin → Staff (2026-12-19): grant/revoke the is_staff flag.
 * Admin only — the layout lets staff into /admin for Orders, so
 * this page checks again and sends staff back to Orders. The API
 * (/api/admin/users) enforces the same server-side.
 */
export default async function AdminStaffPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/orders");
  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
        Staff
      </h1>
      <StaffAdmin />
    </div>
  );
}
