import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/require-admin";
import { ReviewsAdmin } from "@/components/admin/ReviewsAdmin";

export const dynamic = "force-dynamic";

/**
 * Admin review moderation (batch 3). The admin layout already
 * lets staff in for Orders only, so this page redirects staff
 * there; the API routes check again server-side. The list itself is fetched client-side so the
 * status tabs and counts stay live after each action.
 */
export default async function AdminReviewsPage() {
  // Staff may only use Orders (2026-12-19) — send them there. The
  // layout already ensured admin-or-staff, so non-admin = staff.
  if (!(await requireAdmin())) redirect("/admin/orders");
  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
        Reviews
      </h1>
      <ReviewsAdmin />
    </div>
  );
}
