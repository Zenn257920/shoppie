import { Skeleton } from "@/components/ui/skeleton";

/** Admin dashboard loading state — stat cards + recent orders. */
export default function AdminLoading() {
  return (
    <div>
      <Skeleton className="mb-4 h-8 w-56" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-[20px] border border-ink/10 bg-white p-4"
          >
            <Skeleton className="mb-3 size-10 rounded-full" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="mt-2 h-7 w-16" />
          </div>
        ))}
      </div>
      <Skeleton className="mb-3 mt-8 h-7 w-36" />
      <ul className="space-y-2">
        {[0, 1, 2].map((i) => (
          <li
            key={i}
            className="flex items-center gap-2 rounded-[20px] border border-ink/10 bg-white px-4 py-3"
          >
            <Skeleton className="h-5 flex-1" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </li>
        ))}
      </ul>
    </div>
  );
}
