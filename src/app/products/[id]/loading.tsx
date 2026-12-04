import { Skeleton } from "@/components/ui/skeleton";

/** Product detail loading state — image panel + info column. */
export default function ProductLoading() {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <Skeleton className="aspect-[4/5] w-full rounded-[20px]" />
      <div>
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="mt-2 h-4 w-24" />
        <Skeleton className="mt-4 h-6 w-32" />
        <Skeleton className="mt-4 h-4 w-full" />
        <Skeleton className="mt-2 h-4 w-2/3" />
        <div className="mt-6 flex gap-2">
          <Skeleton className="h-10 w-16 rounded-full" />
          <Skeleton className="h-10 w-16 rounded-full" />
          <Skeleton className="h-10 w-16 rounded-full" />
        </div>
        <Skeleton className="mt-6 h-12 w-full rounded-full" />
      </div>
    </div>
  );
}
