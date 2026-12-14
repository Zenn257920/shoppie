import { ReviewsAdmin } from "@/components/admin/ReviewsAdmin";

export const dynamic = "force-dynamic";

/**
 * Admin review moderation (batch 3). The admin layout already
 * gates this section to is_admin users; the API routes check again
 * server-side. The list itself is fetched client-side so the
 * status tabs and counts stay live after each action.
 */
export default function AdminReviewsPage() {
  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">
        Reviews
      </h1>
      <ReviewsAdmin />
    </div>
  );
}
