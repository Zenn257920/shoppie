"use client";

import Link from "next/link";

/**
 * Branded error page (same look as not-found.tsx). Shown when a
 * page throws while rendering; "Try again" re-renders the segment.
 * The raw error is never shown to customers.
 */
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="py-16 text-center sm:py-24">
      <p className="font-display text-sm font-extrabold uppercase tracking-[0.3em] text-brand">
        Oops
      </p>
      <h1 className="mt-3 font-serif text-[clamp(34px,6vw,52px)] font-semibold leading-tight text-ink">
        Something <em className="italic text-brand">went wrong.</em>
      </h1>
      <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
        တစ်ခုခု မှားသွားပါတယ် — ခဏစောင့်ပြီး ထပ်စမ်းကြည့်ပါ။
        <br />
        Please wait a moment and try again.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-ink px-6 py-3 font-display text-[15px] font-bold text-[#f7f3ec] transition-colors hover:bg-brand"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-full border border-ink px-6 py-3 font-display text-[15px] font-bold text-ink transition-colors hover:border-brand hover:text-brand"
        >
          Back to home
        </Link>
      </div>
    </section>
  );
}
