import { Skeleton } from "@/components/ui/skeleton";
import type { AuthMode } from "./AuthCard";
import { cn } from "@/lib/utils";

/**
 * AuthLoading — the loading state for /login and /register
 * (src/app/login/loading.tsx, src/app/register/loading.tsx).
 *
 * Why it exists: /login and /register are async server components that
 * `await searchParams`, so the page suspends during navigation. Before
 * this file existed there was no loading.tsx under login/ or register/,
 * so the nearest boundary was the root src/app/loading.tsx — the HOME
 * skeleton (hero + product grid) — which flashed before the login form
 * on slow connections. This skeleton mirrors the AuthCard instead
 * (brand block + 850×550 white card + ink panel, DESIGN.md §15), so the
 * toggle shows the card taking shape, never the shop home.
 *
 * It is a static mirror of AuthCard's layout (same max-w, radius, panel
 * shape positions, field sizes) with no animation and no fake text —
 * the real card replaces it as soon as the page resolves.
 */
export function AuthLoading({ mode }: { mode: AuthMode }) {
  const isRegister = mode === "register";
  const fields = isRegister ? 4 : 2;
  /** Same positions as AuthCard's panel shape / panel text. */
  const shapeLeft = isRegister ? "50%" : "-250%";
  const textLeft = isRegister ? "50%" : "0%";
  /** Panel skeletons sit on ink, so they use cream tints, not ink/10. */
  const onInk = "bg-cream/20";

  return (
    <div
      data-testid="auth-loading"
      data-mode={mode}
      role="status"
      aria-label={isRegister ? "Loading registration form" : "Loading login form"}
      className="mx-auto w-full max-w-[850px]"
    >
      {/* Brand above the card (same block as AuthCard). */}
      <div className="mb-5 text-center">
        <Skeleton className="mx-auto h-8 w-24 rounded-full sm:h-10 sm:w-32" />
        <Skeleton className="mx-auto mt-2 h-3 w-72 max-w-full" />
        <Skeleton className="mx-auto mt-1.5 h-3 w-48 max-w-full" />
        <Skeleton className="mx-auto mt-2 h-4 w-28 rounded-full" />
      </div>

      <div className="relative flex flex-col overflow-hidden rounded-[30px] bg-white shadow-[0_20px_60px_rgba(23,20,15,0.15)] md:block md:h-[550px]">
        {/* Mobile: compact ink banner on top (same as AuthCard). */}
        <div className="bg-ink px-6 py-7 text-center md:hidden">
          <Skeleton className={cn("mx-auto h-7 w-44 rounded-lg", onInk)} />
          <Skeleton className={cn("mx-auto mt-2 h-4 w-48 max-w-full", onInk)} />
          <Skeleton
            className={cn("mx-auto mt-4 h-11 w-28 rounded-full border border-cream/30", onInk)}
          />
        </div>

        {/* Form side: heading + fields + submit pill. */}
        <div
          className={cn(
            "relative w-full md:absolute md:top-0 md:h-full md:w-1/2",
            isRegister ? "md:left-0" : "md:right-0",
          )}
        >
          <div className="flex h-full items-center justify-center px-6 py-10 md:px-10">
            <div className="w-full max-w-[360px]">
              <Skeleton className="mb-6 h-10 w-44 rounded-lg" />
              <div className="space-y-4">
                {Array.from({ length: fields }).map((_, i) => (
                  <Skeleton key={i} className="h-12 rounded-lg bg-muted" />
                ))}
                <Skeleton className="h-12 w-full rounded-full bg-ink" />
              </div>
            </div>
          </div>
        </div>

        {/* Desktop: the ink panel shape, static (same geometry as AuthCard). */}
        <div
          aria-hidden
          className="absolute top-0 hidden h-full w-[300%] rounded-[150px] bg-ink md:block"
          style={{ left: shapeLeft }}
        />
        {/* Desktop: panel text skeletons, riding where the panel text sits. */}
        <div
          aria-hidden
          className="absolute top-0 hidden h-full w-1/2 md:flex md:items-center md:justify-center"
          style={{ left: textLeft }}
        >
          <div className="px-8 text-center">
            <Skeleton className={cn("mx-auto h-8 w-48 rounded-lg", onInk)} />
            <Skeleton className={cn("mx-auto mt-3 h-4 w-40", onInk)} />
            <Skeleton
              className={cn("mx-auto mt-6 h-11 w-28 rounded-full border border-cream/30", onInk)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * CardFormLoading — the loading state for the small 420px form-card
 * pages (/forgot-password, /reset-password). Same shell as those pages
 * (white rounded-[30px] card, p-6/sm:p-8) with skeleton blocks where
 * the heading, fields and submit pill sit — so navigation to them
 * never flashes the root HOME skeleton, the same reason /login and
 * /register have their own loading.tsx (see AuthLoading above).
 */
export function CardFormLoading({
  fields,
  label,
}: {
  fields: number;
  label: string;
}) {
  return (
    <div
      data-testid="card-form-loading"
      role="status"
      aria-label={label}
      className="mx-auto w-full max-w-[420px] rounded-[30px] bg-white p-6 shadow-[0_20px_60px_rgba(23,20,15,0.15)] sm:p-8"
    >
      <div className="space-y-4">
        <Skeleton className="h-8 w-48 rounded-lg" />
        <Skeleton className="h-4 w-full rounded" />
        {Array.from({ length: fields }).map((_, i) => (
          <Skeleton key={i} className="h-12 rounded-lg bg-muted" />
        ))}
        <Skeleton className="h-12 w-full rounded-full bg-ink" />
      </div>
    </div>
  );
}
