"use client";

import { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { BadgeCheck, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { showErrorToast, showToast } from "@/store/uiSlice";

/**
 * Admin review moderation (batch 3). Filter tabs with counts;
 * "All" lists pending first (the ones waiting on the admin), then
 * newest. Approve / Reject / back-to-Pending go through PATCH,
 * Delete asks first. Every change refetches so the list and counts
 * always show what is stored. Admin UI is English only.
 */

type ReviewStatus = "pending" | "approved" | "rejected";
type Filter = ReviewStatus | "all";

interface AdminReview {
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

interface Counts {
  pending: number;
  approved: number;
  rejected: number;
  all: number;
}

const TABS: { value: Filter; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

const STATUS_BADGE: Record<ReviewStatus, string> = {
  pending: "bg-panel text-ink",
  approved: "bg-brand-soft text-brand-deep",
  rejected: "bg-ink/5 text-ink-soft",
};

function Stars({ rating }: { rating: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`${rating} / 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            "size-4",
            star <= rating
              ? "fill-brand text-brand"
              : "fill-transparent text-line",
          )}
        />
      ))}
    </span>
  );
}

export function ReviewsAdmin() {
  const dispatch = useDispatch();
  const [filter, setFilter] = useState<Filter>("pending");
  const [reviews, setReviews] = useState<AdminReview[] | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async (status: Filter) => {
    try {
      const res = await fetch(`/api/admin/reviews?status=${status}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        reviews: AdminReview[];
        counts: Counts;
      };
      setReviews(json.reviews);
      setCounts(json.counts);
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    void load(filter);
  }, [filter, load]);

  async function moderate(review: AdminReview, status: ReviewStatus) {
    setBusyId(review.id);
    try {
      const res = await fetch(`/api/admin/reviews/${review.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      dispatch(
        showToast(
          status === "approved"
            ? "Review approved — it is now live on the product page."
            : status === "rejected"
              ? "Review rejected."
              : "Review moved back to pending.",
        ),
      );
      await load(filter);
    } catch {
      dispatch(showErrorToast("Could not update the review. Try again."));
    } finally {
      setBusyId(null);
    }
  }

  async function remove(review: AdminReview) {
    if (
      !window.confirm(
        `Delete ${review.reviewerName}'s review of "${review.productName}" for good?`,
      )
    ) {
      return;
    }
    setBusyId(review.id);
    try {
      const res = await fetch(`/api/admin/reviews/${review.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      dispatch(showToast("Review deleted."));
      await load(filter);
    } catch {
      dispatch(showErrorToast("Could not delete the review. Try again."));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Review status">
        {TABS.map((tab) => {
          const active = filter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.value)}
              className={cn(
                "inline-flex min-h-10 items-center gap-2 rounded-full px-4 font-display text-sm font-bold transition-colors",
                active
                  ? "bg-ink text-cream"
                  : "border border-line bg-surface text-ink hover:bg-ink/5",
              )}
            >
              {tab.label}
              {counts && (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-extrabold",
                    active ? "bg-brand text-white" : "bg-panel text-ink",
                  )}
                >
                  {counts[tab.value]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loadFailed && (
        <p className="mt-6 text-sm text-ink-soft">
          Reviews could not be loaded. Refresh the page to try again.
        </p>
      )}

      {!reviews && !loadFailed && (
        <div className="mt-6 space-y-3" aria-hidden="true">
          <div className="h-24 animate-pulse rounded-[4px] border border-line bg-surface" />
          <div className="h-24 animate-pulse rounded-[4px] border border-line bg-surface" />
        </div>
      )}

      {reviews && reviews.length === 0 && (
        <p className="mt-6 text-sm text-ink-soft">
          {filter === "pending"
            ? "No reviews waiting for approval."
            : filter === "all"
              ? "No reviews yet. They appear here when customers write them."
              : `No ${filter} reviews.`}
        </p>
      )}

      {reviews && reviews.length > 0 && (
        <ul className="mt-6 space-y-3">
          {reviews.map((review) => (
            <li
              key={review.id}
              className="rounded-[4px] border border-line bg-surface p-4"
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-display text-sm font-extrabold text-ink">
                  {review.productName}
                </span>
                <Stars rating={review.rating} />
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.06em]",
                    STATUS_BADGE[review.status],
                  )}
                >
                  {review.status}
                </span>
                {review.verifiedBuyer && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.06em] text-brand-deep">
                    <BadgeCheck className="size-3.5" />
                    Verified buyer
                  </span>
                )}
                <span className="text-xs text-ink-soft">
                  {new Date(review.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>

              {review.text ? (
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink">
                  {review.text}
                </p>
              ) : (
                <p className="mt-2 text-sm italic text-ink-soft">
                  Stars only, no written review.
                </p>
              )}

              <p className="mt-2 text-xs text-ink-soft">
                {review.reviewerName} · {review.reviewerEmail}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {review.status !== "approved" && (
                  <button
                    type="button"
                    disabled={busyId === review.id}
                    onClick={() => void moderate(review, "approved")}
                    className="inline-flex min-h-10 items-center rounded-full bg-ink px-4 font-display text-sm font-bold text-cream transition-colors hover:bg-brand disabled:opacity-60"
                  >
                    Approve
                  </button>
                )}
                {review.status !== "rejected" && (
                  <button
                    type="button"
                    disabled={busyId === review.id}
                    onClick={() => void moderate(review, "rejected")}
                    className="inline-flex min-h-10 items-center rounded-full border border-line bg-surface px-4 font-display text-sm font-bold text-ink transition-colors hover:bg-ink/5 disabled:opacity-60"
                  >
                    Reject
                  </button>
                )}
                {review.status !== "pending" && (
                  <button
                    type="button"
                    disabled={busyId === review.id}
                    onClick={() => void moderate(review, "pending")}
                    className="inline-flex min-h-10 items-center rounded-full border border-line bg-surface px-4 font-display text-sm font-bold text-ink transition-colors hover:bg-ink/5 disabled:opacity-60"
                  >
                    Back to pending
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyId === review.id}
                  onClick={() => void remove(review)}
                  className="inline-flex min-h-10 items-center rounded-full px-4 font-display text-sm font-bold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
