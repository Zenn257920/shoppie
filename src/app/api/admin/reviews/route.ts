import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import {
  getReviewCounts,
  isReviewStatus,
  listAdminReviews,
} from "@/lib/reviews";

/**
 * GET /api/admin/reviews?status=pending|approved|rejected|all —
 * moderation list (admin only). Default "all", ordered pending
 * first then newest (see listAdminReviews). Counts ride along for
 * the filter tabs. An unknown status value is a 400.
 */
export async function GET(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }

  const statusParam = new URL(req.url).searchParams.get("status") ?? "all";
  if (statusParam !== "all" && !isReviewStatus(statusParam)) {
    return NextResponse.json(
      { error: "status must be pending, approved, rejected or all" },
      { status: 400 },
    );
  }

  const [reviews, counts] = await Promise.all([
    listAdminReviews(statusParam),
    getReviewCounts(),
  ]);
  return NextResponse.json({ reviews, counts });
}
