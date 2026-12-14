import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  getApprovedReviews,
  getOwnReview,
  productExists,
  summariseReviews,
  upsertReview,
} from "@/lib/reviews";

/**
 * Product reviews (batch 3). GET is public (guests browse product
 * pages) and returns approved reviews only; POST needs a signed-in
 * customer and always lands as "pending" for admin moderation.
 * Real reviews only — nothing here is seeded (DESIGN.md §10).
 */

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MAX_TEXT_LENGTH = 1000;

/**
 * GET /api/products/[id]/reviews — approved reviews, newest first,
 * plus the average/count and (when signed in) the customer's own
 * review in whatever state it is, so the form can prefill and show
 * its moderation status. 404 when the product does not exist.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!UUID_RE.test(id) || !(await productExists(id))) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const [list, currentUser] = await Promise.all([
    getApprovedReviews(id),
    getCurrentUser(),
  ]);
  const ownReview = currentUser
    ? await getOwnReview(id, currentUser.id)
    : null;

  return NextResponse.json({
    reviews: list,
    ...summariseReviews(list),
    ownReview,
  });
}

/**
 * POST /api/products/[id]/reviews — write or edit my review.
 * Body: { rating: 1-5 integer, text?: string up to 1000 chars }.
 * One review per customer per product: resubmitting edits the same
 * row and resets it to "pending". The user id always comes from
 * the session — a client-sent id is ignored.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json(
      { error: "Sign in to write a review" },
      { status: 401 },
    );
  }

  const { id } = await params;
  if (!UUID_RE.test(id) || !(await productExists(id))) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const data = (body ?? {}) as { rating?: unknown; text?: unknown };

  if (
    typeof data.rating !== "number" ||
    !Number.isInteger(data.rating) ||
    data.rating < 1 ||
    data.rating > 5
  ) {
    return NextResponse.json(
      { error: "Rating must be a whole number from 1 to 5" },
      { status: 400 },
    );
  }
  if (data.text !== undefined && typeof data.text !== "string") {
    return NextResponse.json(
      { error: "Review text must be a string" },
      { status: 400 },
    );
  }
  const text = (data.text ?? "").trim();
  if (text.length > MAX_TEXT_LENGTH) {
    return NextResponse.json(
      { error: `Review text must be ${MAX_TEXT_LENGTH} characters or less` },
      { status: 400 },
    );
  }

  const ownReview = await upsertReview({
    productId: id,
    userId: currentUser.id,
    rating: data.rating,
    text,
  });
  return NextResponse.json({ ownReview });
}
