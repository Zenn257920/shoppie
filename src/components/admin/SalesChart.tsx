import type { SalesData, SalesSummary } from "@/lib/sales";
import { formatKs } from "@/lib/utils";

/**
 * Admin sales section (batch 3): 30-day revenue bar chart, summary
 * mini-stats and top products. Presentational and server-safe — the
 * only interactivity is each bar's native <title> tooltip, so no
 * client hooks and no chart library.
 *
 * Visual language matches the dashboard stat cards (DESIGN.md §22:
 * admin keeps its 20px white cards and Baloo 2 numbers; orange is
 * the one accent, today stands out in ink).
 */

// SVG plot geometry. The viewBox stretches to the card width
// (preserveAspectRatio="none") while the height stays fixed, so bars
// simply get wider on desktop; date labels are HTML below the SVG so
// their text never scales/distorts.
const PLOT_WIDTH = 600;
const PLOT_HEIGHT = 200;
const BASELINE_Y = 196;
const MAX_BAR_HEIGHT = 188;
const SLOT = PLOT_WIDTH / 30;
const BAR_WIDTH = 12;

/** Axis label positions: every 7 days, plus today (index 29). */
const LABEL_INDICES = [0, 7, 14, 21, 29];

function SummaryStat({
  label,
  summary,
}: {
  label: string;
  summary: SalesSummary;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 break-words font-display text-base font-extrabold leading-tight sm:text-2xl">
        {formatKs(summary.revenue)}
      </p>
      <p className="mt-0.5 text-xs font-bold text-muted-foreground sm:text-sm">
        {summary.orderCount}{" "}
        {summary.orderCount === 1 ? "order" : "orders"}
      </p>
    </div>
  );
}

export function SalesChart({ data }: { data: SalesData }) {
  const { days, today, last7Days, last30Days, topProducts, hasOrders } = data;
  const peak = days.reduce((best, day) =>
    day.revenue > best.revenue ? day : best,
  );

  return (
    <section className="mt-8">
      <h2 className="font-display text-xl font-extrabold tracking-[-0.02em]">
        Sales — last 30 days
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Non-cancelled orders · order totals incl. delivery fee · Yangon
        dates
      </p>

      <div className="mt-3 rounded-[20px] border border-ink/10 bg-white p-4 sm:p-5">
        <div className="grid grid-cols-3 gap-3 sm:gap-6">
          <SummaryStat label="Today" summary={today} />
          <SummaryStat label="Last 7 days" summary={last7Days} />
          <SummaryStat label="Last 30 days" summary={last30Days} />
        </div>

        {!hasOrders ? (
          <p className="mt-5 border-t border-line pt-5 text-sm text-muted-foreground">
            No sales in the last 30 days yet — the daily chart and top
            products will appear here as soon as orders come in.
          </p>
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-bold text-muted-foreground">
              <p className="flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block size-2.5 rounded-[2px] bg-brand" />
                  Daily revenue
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block size-2.5 rounded-[2px] bg-ink" />
                  Today
                </span>
              </p>
              <p>
                Peak{" "}
                <span className="font-display text-sm font-extrabold text-ink">
                  {formatKs(peak.revenue)}
                </span>{" "}
                · {peak.label}
              </p>
            </div>

            <svg
              viewBox={`0 0 ${PLOT_WIDTH} ${PLOT_HEIGHT}`}
              preserveAspectRatio="none"
              className="mt-2 h-44 w-full sm:h-52"
              role="img"
              aria-label={`Daily revenue for the last 30 days. Total ${formatKs(last30Days.revenue)} from ${last30Days.orderCount} orders. Peak day ${peak.fullLabel} with ${formatKs(peak.revenue)}.`}
            >
              {/* Hairline gridlines at 25/50/75/100% of the peak. */}
              {[0.25, 0.5, 0.75, 1].map((fraction) => (
                <line
                  key={fraction}
                  x1={0}
                  x2={PLOT_WIDTH}
                  y1={BASELINE_Y - MAX_BAR_HEIGHT * fraction}
                  y2={BASELINE_Y - MAX_BAR_HEIGHT * fraction}
                  className="stroke-line"
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {days.map((day, i) => {
                const height =
                  day.revenue > 0 && peak.revenue > 0
                    ? Math.max(
                        3,
                        (day.revenue / peak.revenue) * MAX_BAR_HEIGHT,
                      )
                    : 2;
                return (
                  <rect
                    key={day.date}
                    x={i * SLOT + (SLOT - BAR_WIDTH) / 2}
                    y={BASELINE_Y - height}
                    width={BAR_WIDTH}
                    height={height}
                    className={
                      day.revenue === 0
                        ? "fill-line"
                        : day.isToday
                          ? "fill-ink"
                          : "fill-brand hover:opacity-75"
                    }
                  >
                    <title>
                      {day.fullLabel} — {formatKs(day.revenue)} ·{" "}
                      {day.orderCount}{" "}
                      {day.orderCount === 1 ? "order" : "orders"}
                    </title>
                  </rect>
                );
              })}
              {/* Baseline */}
              <line
                x1={0}
                x2={PLOT_WIDTH}
                y1={BASELINE_Y}
                y2={BASELINE_Y}
                className="stroke-ink/30"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {/* Sparse date labels, aligned to their bar slots. */}
            <div className="relative mt-2 h-4 text-[11px] font-bold text-muted-foreground">
              {LABEL_INDICES.map((i) => {
                const day = days[i];
                const isFirst = i === 0;
                const isLast = i === days.length - 1;
                return (
                  <span
                    key={day.date}
                    className={`absolute whitespace-nowrap ${
                      isLast ? "text-ink" : ""
                    }`}
                    style={
                      isFirst
                        ? { left: 0 }
                        : isLast
                          ? { right: 0 }
                          : {
                              left: `${((i + 0.5) / days.length) * 100}%`,
                              transform: "translateX(-50%)",
                            }
                    }
                  >
                    {day.label}
                    {isLast ? " · today" : ""}
                  </span>
                );
              })}
            </div>

            {topProducts.length > 0 && (
              <div className="mt-6 border-t border-line pt-4">
                <h3 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
                  Top products · last 30 days
                </h3>
                <ul className="mt-1">
                  {topProducts.map((product, i) => (
                    <li
                      key={product.productName}
                      className="flex items-center justify-between gap-3 border-b border-line/60 py-2.5 last:border-b-0"
                    >
                      <p className="flex min-w-0 items-baseline gap-2.5">
                        <span className="font-display text-sm font-extrabold text-brand">
                          {i + 1}
                        </span>
                        <span className="truncate text-sm font-bold">
                          {product.productName}
                        </span>
                      </p>
                      <p className="shrink-0 text-right">
                        <span className="font-display text-sm font-extrabold sm:text-base">
                          {formatKs(product.revenue)}
                        </span>
                        <span className="ml-2 text-xs font-bold text-muted-foreground">
                          {product.quantity} sold
                        </span>
                      </p>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-muted-foreground">
                  Product revenue is quantity × price each — delivery
                  fees and promo discounts are not included here.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
