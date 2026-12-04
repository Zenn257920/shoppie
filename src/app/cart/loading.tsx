import { Skeleton } from "@/components/ui/skeleton";

/** Cart loading state — line rows + summary card. */
export default function CartLoading() {
  return (
    <div>
      <Skeleton className="mb-6 h-8 w-40" />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
        <ul className="space-y-3">
          {[0, 1].map((i) => (
            <li
              key={i}
              className="flex items-center gap-3 rounded-[20px] border border-ink/10 bg-white p-3"
            >
              <Skeleton className="h-20 w-16 shrink-0 rounded-xl" />
              <div className="flex-1">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="mt-2 h-4 w-28" />
                <Skeleton className="mt-3 h-10 w-24 rounded-full" />
              </div>
              <Skeleton className="h-5 w-16" />
            </li>
          ))}
        </ul>
        <div className="rounded-[20px] border border-ink/10 bg-white p-5">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="mt-4 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-full" />
          <Skeleton className="mt-3 h-5 w-full" />
          <Skeleton className="mt-5 h-12 w-full rounded-full" />
          <Skeleton className="mt-2 h-11 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}
