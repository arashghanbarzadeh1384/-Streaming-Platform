import { Skeleton } from "@/components/ui/skeleton";

export default function RootLoading() {
  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-36" />
          <div className="flex gap-2"><Skeleton className="size-10" /><Skeleton className="size-10" /></div>
        </div>
        <Skeleton className="h-[52vh] min-h-80 w-full rounded-3xl" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="aspect-[2/3] w-full rounded-xl" />)}
        </div>
      </div>
    </div>
  );
}
