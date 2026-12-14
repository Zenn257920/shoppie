"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useDispatch } from "react-redux";
import { BadgeCheck, Star } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { showErrorToast, showToast } from "@/store/uiSlice";

/**
 * Product reviews (batch 3): approved real reviews only — never
 * seeded or invented (DESIGN.md §10). When there are none yet the
 * section says so plainly. Signed-in customers write/edit one
 * review per product; every submit goes back to "pending" for
 * admin moderation, and the status note under the form says where
 * their review stands. Guests get a sign-in prompt that returns
 * to this product (?next=).
 *
 * Copy is local to this component (EN + MY); only `lang` comes
 * from the shared i18n hook.
 */

interface PublicReview {
  id: string;
  rating: number;
  text: string;
  reviewerName: string;
  verifiedBuyer: boolean;
  createdAt: string;
}

interface OwnReview {
  rating: number;
  text: string;
  status: "pending" | "approved" | "rejected";
}

interface ReviewsResponse {
  reviews: PublicReview[];
  averageRating: number | null;
  reviewCount: number;
  ownReview: OwnReview | null;
}

const COPY = {
  en: {
    heading: "Reviews",
    count: (n: number) => `${n} ${n === 1 ? "review" : "reviews"}`,
    noReviews:
      "No reviews yet. Be the first to share how this piece feels.",
    verifiedBuyer: "Verified buyer",
    writeTitle: "Write a review",
    editTitle: "Your review",
    ratingLabel: "Your rating",
    placeholder: "How was the fit, fabric and delivery? (optional)",
    submit: "Submit review",
    update: "Update review",
    submitting: "Submitting…",
    signInPrompt: "Sign in to write a review.",
    signIn: "Sign in",
    statusPending:
      "Your review is awaiting approval. It will appear here once approved.",
    statusApproved:
      "Your review is live. Editing it sends it back for approval.",
    statusRejected:
      "Your review was not approved. Edit it and submit again.",
    toastSuccess: "Thanks — your review is awaiting approval.",
    toastError: "Could not submit your review. Please try again.",
    pickRating: "Please pick a star rating first.",
    loadError: "Reviews could not be loaded.",
  },
  my: {
    heading: "သုံးသပ်ချက်များ",
    count: (n: number) => `သုံးသပ်ချက် ${n} ခု`,
    noReviews:
      "သုံးသပ်ချက် မရှိသေးပါ။ ဒီအထည်အကြောင်း ပထမဆုံး ရေးပေးပါ။",
    verifiedBuyer: "ဝယ်ယူပြီးသူ",
    writeTitle: "သုံးသပ်ချက် ရေးရန်",
    editTitle: "သင့်သုံးသပ်ချက်",
    ratingLabel: "အဆင့်သတ်မှတ်ရန်",
    placeholder:
      "အတိုင်းအတာ၊ အထည်အမျိုးအစားနဲ့ ပို့ဆောင်မှု ဘယ်လိုရှိလဲ။ (မရေးလည်းရပါတယ်)",
    submit: "သုံးသပ်ချက် တင်ရန်",
    update: "သုံးသပ်ချက် ပြင်ရန်",
    submitting: "တင်နေသည်…",
    signInPrompt: "သုံးသပ်ချက် ရေးရန် အကောင့်ဝင်ပါ။",
    signIn: "အကောင့်ဝင်ရန်",
    statusPending:
      "သင့်သုံးသပ်ချက်ကို စစ်ဆေးနေဆဲပါ။ အတည်ပြုပြီးမှ ဒီနေရာမှာ ပေါ်လာပါမယ်။",
    statusApproved:
      "သင့်သုံးသပ်ချက် ပေါ်နေပါပြီ။ ပြင်လိုက်ရင် ပြန်စစ်ဆေးရပါမယ်။",
    statusRejected:
      "သင့်သုံးသပ်ချက်ကို အတည်မပြုခဲ့ပါ။ ပြင်ပြီး ပြန်တင်ပေးပါ။",
    toastSuccess:
      "ကျေးဇူးတင်ပါတယ် — သုံးသပ်ချက်ကို စစ်ဆေးပြီးမှ ပေါ်လာပါမယ်။",
    toastError: "သုံးသပ်ချက် တင်၍မရပါ။ ထပ်စမ်းကြည့်ပါ။",
    pickRating: "ကြယ်အဆင့် အရင်ရွေးပေးပါ။",
    loadError: "သုံးသပ်ချက်များ ဖွင့်၍မရပါ။",
  },
} as const;

/** Read-only star row; filled stars are brand orange. */
function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-0.5", className)}
      role="img"
      aria-label={`${rating} / 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            "size-4",
            star <= Math.round(rating)
              ? "fill-brand text-brand"
              : "fill-transparent text-line",
          )}
        />
      ))}
    </span>
  );
}

export function ProductReviews({ productId }: { productId: string }) {
  const { lang } = useLanguage();
  const copy = COPY[lang];
  const dispatch = useDispatch();
  const { data: session, isPending: sessionPending } = useSession();

  const [data, setData] = useState<ReviewsResponse | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/products/${productId}/reviews`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as ReviewsResponse;
      setData(json);
      setLoadFailed(false);
      if (json.ownReview) {
        setRating(json.ownReview.rating);
        setText(json.ownReview.text);
      }
    } catch {
      setLoadFailed(true);
    }
  }, [productId]);

  useEffect(() => {
    void load();
  }, [load]);

  const ownReview = data?.ownReview ?? null;
  const statusNote = ownReview
    ? ownReview.status === "pending"
      ? copy.statusPending
      : ownReview.status === "approved"
        ? copy.statusApproved
        : copy.statusRejected
    : null;

  async function handleSubmit() {
    if (rating < 1) {
      dispatch(showErrorToast(copy.pickRating));
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/products/${productId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, text }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      dispatch(showToast(copy.toastSuccess));
      await load();
    } catch {
      dispatch(showErrorToast(copy.toastError));
    } finally {
      setSubmitting(false);
    }
  }

  function formatDate(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString(lang === "my" ? "my-MM" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  return (
    <section aria-label={copy.heading} className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-3 border-t border-line pt-8">
        <h2
          className={cn(
            "text-2xl font-semibold tracking-[-0.01em] text-ink",
            lang === "en" ? "font-serif" : "font-display font-extrabold",
          )}
        >
          {copy.heading}
        </h2>
        {data && data.reviewCount > 0 && data.averageRating !== null && (
          <div className="flex items-center gap-2">
            <span className="font-display text-xl font-extrabold text-ink">
              {data.averageRating.toFixed(1)}
            </span>
            <Stars rating={data.averageRating} />
            <span className="text-sm text-ink-soft">
              {copy.count(data.reviewCount)}
            </span>
          </div>
        )}
      </div>

      {!data && !loadFailed && (
        <div className="mt-6 space-y-3" aria-hidden="true">
          <div className="h-20 animate-pulse rounded-[4px] border border-line bg-surface" />
          <div className="h-20 animate-pulse rounded-[4px] border border-line bg-surface" />
        </div>
      )}

      {loadFailed && (
        <p className="mt-6 text-sm text-ink-soft">{copy.loadError}</p>
      )}

      {data && data.reviewCount === 0 && (
        <p className="mt-6 text-sm text-ink-soft">{copy.noReviews}</p>
      )}

      {data && data.reviews.length > 0 && (
        <ul className="mt-6 space-y-3">
          {data.reviews.map((review) => (
            <li
              key={review.id}
              className="rounded-[4px] border border-line bg-surface p-4"
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Stars rating={review.rating} />
                <span className="text-sm font-bold text-ink">
                  {review.reviewerName}
                </span>
                {review.verifiedBuyer && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.06em] text-brand-deep">
                    <BadgeCheck className="size-3.5" />
                    {copy.verifiedBuyer}
                  </span>
                )}
                <span className="text-xs text-ink-soft">
                  {formatDate(review.createdAt)}
                </span>
              </div>
              {review.text && (
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink">
                  {review.text}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 rounded-[4px] border border-line bg-surface p-4 sm:p-5">
        {!sessionPending && !session && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink">{copy.signInPrompt}</p>
            <Link
              href={`/login?next=/products/${productId}`}
              className="inline-flex min-h-10 items-center rounded-full bg-ink px-5 font-display text-sm font-bold text-cream transition-colors hover:bg-brand"
            >
              {copy.signIn}
            </Link>
          </div>
        )}

        {session && (
          <div>
            <h3 className="font-display text-base font-extrabold text-ink">
              {ownReview ? copy.editTitle : copy.writeTitle}
            </h3>
            {statusNote && (
              <p className="mt-1 text-sm text-ink-soft">{statusNote}</p>
            )}
            <div
              className="mt-3 flex items-center gap-1"
              role="radiogroup"
              aria-label={copy.ratingLabel}
              onMouseLeave={() => setHoverRating(0)}
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= (hoverRating || rating);
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`${star} / 5`}
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onFocus={() => setHoverRating(star)}
                    onBlur={() => setHoverRating(0)}
                    className="flex size-10 items-center justify-center rounded-full transition-colors hover:bg-brand-soft"
                  >
                    <Star
                      className={cn(
                        "size-6",
                        active
                          ? "fill-brand text-brand"
                          : "fill-transparent text-line",
                      )}
                    />
                  </button>
                );
              })}
            </div>
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={1000}
              rows={3}
              placeholder={copy.placeholder}
              className="mt-3 w-full rounded-[4px] border border-line bg-cream px-3 py-2 text-sm text-ink placeholder:text-ink-soft focus:border-ink focus:outline-none"
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs text-ink-soft">{text.length}/1000</span>
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={submitting}
                className="inline-flex min-h-11 items-center rounded-full bg-ink px-6 font-display text-sm font-bold text-cream transition-colors hover:bg-brand disabled:opacity-60"
              >
                {submitting
                  ? copy.submitting
                  : ownReview
                    ? copy.update
                    : copy.submit}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
