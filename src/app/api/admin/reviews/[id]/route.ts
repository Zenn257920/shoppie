import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/require-admin";
import {
  deleteReview,
  isReviewStatus,
  setReviewStatus,
} from "@/lib/reviews";

/**
 * Admin review moderation (batch 3): PATCH sets the status
 * (approved / rejected / back to pending), DELETE removes the row
 * for good. Both are admin-only and 404 on an unknown id.
 */

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** PATCH /api/admin/reviews/[id] — body { status }. */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const status = (body as { status?: unknown } | null)?.status;
  if (!isReviewStatus(status)) {
    return NextResponse.json(
      { error: "status must be approved, rejected or pending" },
      { status: 400 },
    );
  }

  const { id } = await params;
  if (!UUID_RE.test(id) || !(await setReviewStatus(id, status))) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, status });
}

/** DELETE /api/admin/reviews/[id] — permanent. */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin only" }, { status: 403 });
  }

  const { id } = await params;
  if (!UUID_RE.test(id) || !(await deleteReview(id))) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
