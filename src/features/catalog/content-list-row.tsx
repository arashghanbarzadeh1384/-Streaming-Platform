"use client";

import { ContentImage as Image } from "@/components/shared/content-image";
import Link from "next/link";
import { Check, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Rating } from "@/components/streaming/rating";
import { CONTENT_TYPE_LABELS } from "@/lib/constants";
import { formatDuration, formatNumber } from "@/lib/formatters";
import { useAppStore } from "@/stores/app-store";
import type { Title } from "@/types";

export function ContentListRow({ item }: { item: Title }) {
  const watchlist = useAppStore((state) => state.watchlist);
  const toggleWatchlist = useAppStore((state) => state.toggleWatchlist);
  const saved = watchlist.includes(item.id);

  function toggle() {
    toggleWatchlist(item.id);
    toast.success(saved ? `«${item.title}» از لیست شما حذف شد.` : `«${item.title}» به لیست شما اضافه شد.`);
  }

  return (
    <article className="group grid gap-4 rounded-2xl border border-border bg-surface/55 p-3 transition-colors hover:border-border-strong hover:bg-surface-2 sm:grid-cols-[120px_1fr_auto] sm:items-center sm:p-4">
      <Link href={`/title/${item.slug}`} className="relative aspect-[2/3] w-24 overflow-hidden rounded-xl bg-surface-2 sm:w-full">
        <Image src={item.poster} alt={`پوستر ${item.title}`} fill sizes="120px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
      </Link>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{CONTENT_TYPE_LABELS[item.type]}</Badge>
          {item.exclusive && <Badge>پرده اورجینال</Badge>}
          <span className="text-[11px] text-muted">{formatNumber(item.releaseYear)} · {item.ageRating} · {item.quality}</span>
        </div>
        <Link href={`/title/${item.slug}`} className="mt-2 block">
          <h3 className="text-lg font-bold transition-colors group-hover:text-primary">{item.title}</h3>
        </Link>
        <p className="mt-1 text-xs text-muted-2">{item.originalTitle}</p>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">{item.description}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Rating value={item.rating} />
          <span className="text-xs text-muted">{item.type === "series" ? `${formatNumber(item.seasons?.length ?? 1)} فصل` : formatDuration(item.runtime)}</span>
          <span className="text-xs text-muted">کارگردان: {item.director}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 sm:flex-col">
        <Button asChild className="flex-1 sm:w-full"><Link href={`/watch/${item.id}`}><Play className="fill-current" /> تماشا</Link></Button>
        <Button variant="secondary" size="icon" onClick={toggle} aria-label={saved ? "حذف از لیست من" : "افزودن به لیست من"}>
          {saved ? <Check className="text-primary" /> : <Plus />}
        </Button>
        <Button asChild variant="ghost" className="hidden sm:flex"><Link href={`/title/${item.slug}`}>جزئیات</Link></Button>
      </div>
    </article>
  );
}
