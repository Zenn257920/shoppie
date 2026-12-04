import { Skeleton } from "@/components/ui/skeleton";

/** Admin orders loading state — order card rows. */
export default function AdminOrdersLoading() {
  return (
    <div>
      <Skeleton className="mb-4 h-8 w-32" />
      <ul className="space-y-4">
        {[0, 1, 2].map((i) => (
          <li key={i} className="rounded-[20px] border border-ink/10 bg-white p-4">
            <div className="flex justify-between gap-2">
              <Skeleton className="h-5 w-40 sm:w-56" />
              <Skeleton className="h-8 w-24 rounded-full sm:w-32" />
            </div>
            <Skeleton className="mt-2 h-4 w-full max-w-72" />
            <Skeleton className="mt-3 h-4 w-2/3" />
          </li>
        ))}
      </ul>
    </div>
  );
}
