import { Skeleton } from "@/components/ui/skeleton";

/** My orders loading state — heading + order cards (no search form;
 * order history is account-only now). */
export default function OrdersLoading() {
  return (
    <div>
      <Skeleton className="mb-4 h-8 w-48" />
      <ul className="space-y-4">
        {[0, 1].map((i) => (
          <li key={i} className="rounded-[20px] border border-ink/10 bg-white p-4">
            <div className="flex justify-between gap-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="mt-2 h-4 w-64" />
            <Skeleton className="mt-3 h-4 w-3/4" />
          </li>
        ))}
      </ul>
    </div>
  );
}
