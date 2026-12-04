import { Skeleton } from "@/components/ui/skeleton";

/** Order tracking loading state — search bar + order cards. */
export default function OrdersLoading() {
  return (
    <div>
      <Skeleton className="mb-4 h-8 w-48" />
      <div className="mb-6 flex gap-2">
        <Skeleton className="h-11 flex-1 rounded-full" />
        <Skeleton className="h-11 w-20 rounded-full" />
      </div>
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
