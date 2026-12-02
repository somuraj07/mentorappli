import { Skeleton } from "@/components/ui/primitives";

export default function Loading() {
  return (
    <div aria-busy className="flex flex-col gap-8">
      <div className="flex items-center gap-5">
        <Skeleton className="size-14 rounded-[18px]" />
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-64" />
        </div>
      </div>
      <Skeleton className="h-11 w-full max-w-md rounded-full" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-[var(--radius-lg)]" />
        ))}
      </div>
      <Skeleton className="h-96 w-full rounded-[var(--radius-lg)]" />
    </div>
  );
}
