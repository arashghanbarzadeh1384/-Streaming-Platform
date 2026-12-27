import { MovieCard } from "@/components/streaming/movie-card";
import { cn } from "@/lib/utils";
import type { Title } from "@/types";

export function ContentGrid({ items, className, progressByTitle }: { items: Title[]; className?: string; progressByTitle?: Record<string, number> }) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5", className)}>
      {items.map((item, index) => (
        <MovieCard key={item.id} item={item} priority={index < 5} progress={progressByTitle?.[item.id]} />
      ))}
    </div>
  );
}
