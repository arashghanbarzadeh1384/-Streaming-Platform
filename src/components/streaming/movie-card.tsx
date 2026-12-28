"use client";

import { useState } from "react";
import { ContentImage as Image } from "@/components/shared/content-image";
import Link from "next/link";
import { Check, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WatchProgress } from "@/components/streaming/watch-progress";
import { Rating } from "@/components/streaming/rating";
import { ensureLocalTitle } from "@/features/catalog/tmdb-actions";
import { ApiError } from "@/lib/api/types";
import { CONTENT_TYPE_LABELS } from "@/lib/constants";
import { formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";
import type { Title } from "@/types";

interface MovieCardProps {
  item: Title;
  progress?: number;
  className?: string;
  priority?: boolean;
  compact?: boolean;
}

export function MovieCard({
  item,
  progress,
  className,
  priority = false,
  compact = false,
}: MovieCardProps) {
  const watchlist = useAppStore((state) => state.watchlist);
  const titles = useAppStore((state) => state.titles);
  const toggleWatchlist = useAppStore((state) => state.toggleWatchlist);
  const [pending, setPending] = useState(false);
  const localMatch = titles.find((entry) => entry.slug === item.slug);
  const saved = watchlist.includes(localMatch?.id ?? item.id);

  async function toggle(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (pending) return;
    setPending(true);
    try {
      const local = await ensureLocalTitle(item);
      const wasSaved = useAppStore.getState().watchlist.includes(local.id);
      toggleWatchlist(local.id);
      toast.success(
        wasSaved
          ? `«${item.title}» از لیست شما حذف شد.`
          : `«${item.title}» به لیست شما اضافه شد.`,
      );
    } catch (caught) {
      toast.error(
        caught instanceof ApiError
          ? caught.message
          : "امکان افزودن این عنوان به لیست نیست. اتصال سرور را بررسی کنید.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <article className={cn("group relative min-w-0", className)}>
      <Link
        href={`/title/${item.slug}`}
        className="block focus-visible:rounded-xl"
      >
        <div className="poster-shadow relative aspect-[2/3] overflow-hidden rounded-xl border border-white/8 bg-surface-2 transition-all duration-300 group-hover:-translate-y-1.5 group-hover:border-white/20 group-hover:shadow-[0_24px_50px_-20px_rgba(0,0,0,.9)]">
          <Image
            src={item.poster}
            alt={`پوستر ${item.title}`}
            fill
            priority={priority}
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 28vw, 220px"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/10 opacity-80 transition-opacity group-hover:opacity-100" />
          <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
            {item.exclusive ? (
              <Badge variant="dark" className="border-primary/30 text-primary">
                پرده اورجینال
              </Badge>
            ) : (
              <span />
            )}
          </div>
          <div className="absolute inset-x-0 bottom-0 translate-y-2 p-3 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <div className="mb-2 flex items-center justify-between gap-2">
              <Badge variant="dark">{CONTENT_TYPE_LABELS[item.type]}</Badge>
              <Rating value={item.rating} className="text-white" />
            </div>
            <Button variant="white" size="sm" className="w-full" asChild>
              <span>
                <Play className="fill-current" /> تماشا
              </span>
            </Button>
          </div>
          {progress !== undefined && (
            <WatchProgress
              value={progress}
              className="absolute inset-x-0 bottom-0 z-10 h-1 rounded-none"
            />
          )}
        </div>
        {!compact && (
          <div className="mt-3 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold transition-colors group-hover:text-primary">
                {item.title}
              </h3>
              <p className="mt-1 text-[11px] text-muted">
                {formatNumber(item.releaseYear)}
                {item.type === "series"
                  ? item.seasons?.length
                    ? ` · ${formatNumber(item.seasons.length)} فصل`
                    : " · سریال"
                  : item.runtime > 0
                    ? ` · ${formatNumber(item.runtime)} دقیقه`
                    : ""}
              </p>
            </div>
            {item.ageRating ? (
              <span className="mt-0.5 shrink-0 text-[11px] font-semibold text-muted">
                {item.ageRating}
              </span>
            ) : null}
          </div>
        )}
      </Link>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-label={saved ? "حذف از لیست من" : "افزودن به لیست من"}
        className={cn(
          "absolute end-3 top-3 z-20 flex size-8 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white opacity-0 backdrop-blur-md transition-all hover:bg-white hover:text-black focus-visible:opacity-100 group-hover:opacity-100",
          saved && "opacity-100",
          pending && "animate-pulse",
        )}
      >
        {saved ? <Check className="size-4" /> : <Plus className="size-4" />}
      </button>
    </article>
  );
}
