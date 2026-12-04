import { Skeleton } from "@/components/ui/skeleton";

/** Home loading state — hero + filters + product grid skeletons. */
export default function HomeLoading() {
  return (
    <div>
      <div className="mb-8 rounded-[20px] bg-lemon px-6 py-8 sm:px-10 sm:py-10">
        <Skeleton className="h-12 w-48 rounded-full bg-ink/10" />
        <Skeleton className="mt-3 h-4 w-full max-w-md bg-ink/10" />
        <Skeleton className="mt-2 h-4 w-2/3 max-w-sm bg-ink/10" />
        <Skeleton className="mt-5 h-12 w-32 rounded-full bg-ink/10" />
      </div>
      <Skeleton className="mb-4 h-8 w-40" />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Skeleton className="h-11 flex-1 rounded-full" />
        <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden">
          <Skeleton className="h-10 w-24 shrink-0 rounded-full" />
          <Skeleton className="h-10 w-20 shrink-0 rounded-full" />
          <Skeleton className="h-10 w-20 shrink-0 rounded-full" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i}>
            <Skeleton className="aspect-[4/5] w-full rounded-[20px]" />
            <div className="flex justify-between gap-2 pt-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-14" />
            </div>
            <Skeleton className="mt-2 h-3 w-32" />
          </div>
        ))}
      </div>
    </div>
  );
}
