import { Skeleton } from "@/components/ui/skeleton";

/** Admin products loading state — add form + product rows. */
export default function AdminProductsLoading() {
  return (
    <div>
      <Skeleton className="mb-4 h-8 w-32" />
      <div className="mb-6 rounded-[20px] border border-ink/10 bg-white p-4 sm:p-6">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="mt-2 h-4 w-full max-w-72" />
        <Skeleton className="mt-4 h-11 w-full rounded-full" />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-11 w-full rounded-full" />
          <Skeleton className="h-11 w-full rounded-full" />
        </div>
        <Skeleton className="mt-4 h-11 w-32 rounded-full" />
      </div>
      <ul className="space-y-4">
        {[0, 1, 2].map((i) => (
          <li key={i} className="rounded-[20px] border border-ink/10 bg-white p-4">
            <div className="flex justify-between gap-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-20" />
            </div>
            <Skeleton className="mt-3 h-4 w-2/3" />
            <Skeleton className="mt-2 h-4 w-1/2" />
            <div className="mt-3 flex gap-2">
              <Skeleton className="h-10 w-16 rounded-full" />
              <Skeleton className="h-10 w-16 rounded-full" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
