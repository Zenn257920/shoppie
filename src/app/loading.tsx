import { Skeleton } from "@/components/ui/skeleton";

/** Home loading state — centred hero + stats + tiles + grid skeletons. */
export default function HomeLoading() {
  return (
    <div>
      <div className="pb-10 pt-8 text-center sm:pt-12">
        <Skeleton className="mx-auto h-4 w-48" />
        <Skeleton className="mx-auto mt-4 h-14 w-full max-w-lg sm:h-20" />
        <Skeleton className="mx-auto mt-4 h-4 w-full max-w-md" />
        <Skeleton className="mx-auto mt-6 h-12 w-44 rounded-full" />
        <div className="mx-auto mt-10 flex max-w-3xl items-end gap-2 sm:gap-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton
              key={i}
              className={`flex-1 rounded-[26px] ${
                i === 0 || i === 3 ? "aspect-[3/3.9]" : "aspect-[3/4.7]"
              }`}
            />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-y-6 border-y border-line py-6 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="mx-auto h-8 w-24" />
        ))}
      </div>
      <Skeleton className="mb-4 mt-12 h-8 w-40" />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Skeleton className="h-11 flex-1 rounded-full" />
        <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden">
          <Skeleton className="h-10 w-24 shrink-0 rounded-full" />
          <Skeleton className="h-10 w-20 shrink-0 rounded-full" />
          <Skeleton className="h-10 w-20 shrink-0 rounded-full" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-[26px] gap-y-[18px] md:grid-cols-3 lg:grid-cols-4">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i}>
            <Skeleton className="aspect-square w-full rounded" />
            <div className="flex justify-between gap-2 pt-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-14" />
            </div>
            <Skeleton className="mt-2 h-3 w-32" />
            <Skeleton className="mt-2 h-11 w-full rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
