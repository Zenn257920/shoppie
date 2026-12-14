import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, reviews, user } from "@/db/schema";

/**
 * Product reviews (batch 3, 2026-12-14). Real reviews only — never
 * seeded or invented (DESIGN.md §10). One review per customer per
 * product; every submit/edit lands as "pending" until the admin
 * approves it, and only "approved" reviews are public.
 *
 * "Verified buyer" is computed at read time, never stored: the
 * reviewer has a DELIVERED order containing a variant of this
 * product (orders → order_items → variants). Computing it live
 * means it can't be faked by the client and never goes stale.
 */

export type ReviewStatus = "pending" | "approved" | "rejected";

export const REVIEW_STATUSES: ReviewStatus[] = [
  "pending",
  "approved",
  "rejected",
];

export function isReviewStatus(value: unknown): value is ReviewStatus {
  return (
    value === "pending" || value === "approved" || value === "rejected"
  );
}

/** Public review row shown on the product page. */
export interface PublicReview {
  id: string;
  rating: number;
  text: string;
  reviewerName: string;
  verifiedBuyer: boolean;
  createdAt: string;
}

/** The signed-in customer's own review (any status), for the form. */
export interface OwnReview {
  rating: number;
  text: string;
  status: ReviewStatus;
}

/** Admin list row: public fields + product, email and status. */
export interface AdminReview {
  id: string;
  productId: string;
  productName: string;
  rating: number;
  text: string;
  status: ReviewStatus;
  reviewerName: string;
  reviewerEmail: string;
  verifiedBuyer: boolean;
  createdAt: string;
}

/**
 * EXISTS subquery: this review's author has a delivered order with
 * a variant of this review's product. Correlated on the reviews row
 * being selected, so it works for both the product page and admin.
 */
const verifiedBuyerExpr = sql<boolean>`exists (
  select 1
  from orders o
  join order_items oi on oi.order_id = o.id
  join variants v on v.id = oi.variant_id
  where o.user_id = ${reviews.userId}
    and o.status = 'delivered'
    and v.product_id = ${reviews.productId}
)`;

/** True when the product row exists (routes 404 otherwise). */
export async function productExists(productId: string): Promise<boolean> {
  const rows = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  return rows.length > 0;
}

/** Approved reviews for one product, newest first. */
export async function getApprovedReviews(
  productId: string,
): Promise<PublicReview[]> {
  const rows = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      text: reviews.text,
      reviewerName: user.name,
      verifiedBuyer: verifiedBuyerExpr,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .innerJoin(user, eq(reviews.userId, user.id))
    .where(
      and(eq(reviews.productId, productId), eq(reviews.status, "approved")),
    )
    .orderBy(desc(reviews.createdAt));
  return rows.map((row) => ({
    ...row,
    verifiedBuyer: row.verifiedBuyer === true,
    createdAt: row.createdAt.toISOString(),
  }));
}

/** Average (1 decimal) + count over approved reviews; null when none. */
export function summariseReviews(list: PublicReview[]): {
  averageRating: number | null;
  reviewCount: number;
} {
  if (list.length === 0) return { averageRating: null, reviewCount: 0 };
  const total = list.reduce((sum, review) => sum + review.rating, 0);
  return {
    averageRating: Math.round((total / list.length) * 10) / 10,
    reviewCount: list.length,
  };
}

/** The customer's own review for a product, whatever its status. */
export async function getOwnReview(
  productId: string,
  userId: string,
): Promise<OwnReview | null> {
  const rows = await db
    .select({
      rating: reviews.rating,
      text: reviews.text,
      status: reviews.status,
    })
    .from(reviews)
    .where(and(eq(reviews.productId, productId), eq(reviews.userId, userId)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    rating: row.rating,
    text: row.text,
    status: isReviewStatus(row.status) ? row.status : "pending",
  };
}

/**
 * Create or replace the customer's review. The UNIQUE
 * (product_id, user_id) constraint is the conflict target, so a
 * second submit edits the same row. Status always resets to
 * "pending" — an edited review is moderated again before it shows.
 * The user id comes from the session, never from the client.
 */
export async function upsertReview(input: {
  productId: string;
  userId: string;
  rating: number;
  text: string;
}): Promise<OwnReview> {
  const [row] = await db
    .insert(reviews)
    .values({
      productId: input.productId,
      userId: input.userId,
      rating: input.rating,
      text: input.text,
      status: "pending",
    })
    .onConflictDoUpdate({
      target: [reviews.productId, reviews.userId],
      set: {
        rating: input.rating,
        text: input.text,
        status: "pending",
        updatedAt: new Date(),
      },
    })
    .returning({
      rating: reviews.rating,
      text: reviews.text,
      status: reviews.status,
    });
  return {
    rating: row.rating,
    text: row.text,
    status: isReviewStatus(row.status) ? row.status : "pending",
  };
}

/**
 * Admin list. With no status filter ("all") pending reviews come
 * first (they are the ones waiting on the admin), then approved,
 * then rejected — newest first inside each group. A single-status
 * filter is plain newest first.
 */
export async function listAdminReviews(
  status: ReviewStatus | "all",
): Promise<AdminReview[]> {
  const base = db
    .select({
      id: reviews.id,
      productId: reviews.productId,
      productName: products.name,
      rating: reviews.rating,
      text: reviews.text,
      status: reviews.status,
      reviewerName: user.name,
      reviewerEmail: user.email,
      verifiedBuyer: verifiedBuyerExpr,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .innerJoin(products, eq(reviews.productId, products.id))
    .innerJoin(user, eq(reviews.userId, user.id));

  const rows =
    status === "all"
      ? await base.orderBy(
          sql`case ${reviews.status} when 'pending' then 0 when 'approved' then 1 else 2 end`,
          desc(reviews.createdAt),
        )
      : await base
          .where(eq(reviews.status, status))
          .orderBy(desc(reviews.createdAt));

  return rows.map((row) => ({
    ...row,
    status: isReviewStatus(row.status) ? row.status : "pending",
    verifiedBuyer: row.verifiedBuyer === true,
    createdAt: row.createdAt.toISOString(),
  }));
}

/** Per-status totals for the admin filter tabs. */
export async function getReviewCounts(): Promise<{
  pending: number;
  approved: number;
  rejected: number;
  all: number;
}> {
  const rows = await db
    .select({ status: reviews.status, count: sql<number>`count(*)::int` })
    .from(reviews)
    .groupBy(reviews.status);
  const counts = { pending: 0, approved: 0, rejected: 0, all: 0 };
  for (const row of rows) {
    if (isReviewStatus(row.status)) counts[row.status] = row.count;
    counts.all += row.count;
  }
  return counts;
}

/** Moderate one review. False when the id does not exist. */
export async function setReviewStatus(
  id: string,
  status: ReviewStatus,
): Promise<boolean> {
  const rows = await db
    .update(reviews)
    .set({ status, updatedAt: new Date() })
    .where(eq(reviews.id, id))
    .returning({ id: reviews.id });
  return rows.length > 0;
}

/** Delete one review for good. False when the id does not exist. */
export async function deleteReview(id: string): Promise<boolean> {
  const rows = await db
    .delete(reviews)
    .where(eq(reviews.id, id))
    .returning({ id: reviews.id });
  return rows.length > 0;
}
