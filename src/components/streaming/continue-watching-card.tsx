"use client";

import { ContentImage as Image } from "@/components/shared/content-image";
import Link from "next/link";
import { Play, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { WatchProgress } from "@/components/streaming/watch-progress";
import { CONTENT_TYPE_LABELS } from "@/lib/constants";
import { formatClock } from "@/lib/formatters";
import { useAppStore } from "@/stores/app-store";
import type { Title, WatchProgress as WatchProgressType } from "@/types";

export function ContinueWatchingCard({ item, progress }: { item: Title; progress: WatchProgressType }) {
  const removeProgress = useAppStore((state) => state.removeProgress);
  const episode = item.seasons?.flatMap((season) => season.episodes).find((entry) => entry.id === progress.episodeId);
  const percent = Math.round((progress.progressSeconds / Math.max(1, progress.durationSeconds)) * 100);
  const remaining = Math.max(0, progress.durationSeconds - progress.progressSeconds);
  const href = `/watch/${item.id}${progress.episodeId ? `?episode=${progress.episodeId}` : ""}`;

  function remove(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    removeProgress(item.id);
    toast.success(`«${item.title}» از ادامه تماشا حذف شد.`);
  }

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-border bg-surface transition-all hover:-translate-y-1 hover:border-border-strong hover:shadow-2xl">
      <Link href={href} className="block">
        <div className="relative aspect-video overflow-hidden bg-surface-2">
          <Image src={episode?.thumbnail ?? item.backdrop} alt={`ادامه تماشای ${item.title}`} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
          <div className="absolute start-3 top-3 flex gap-2">
            <Badge variant="dark">{CONTENT_TYPE_LABELS[item.type]}</Badge>
            {episode && <Badge variant="dark">قسمت {episode.number}</Badge>}
          </div>
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex size-12 scale-90 items-center justify-center rounded-full bg-white text-black opacity-0 shadow-2xl transition-all group-hover:scale-100 group-hover:opacity-100"><Play className="size-5 fill-current ps-0.5" /></span>
          </span>
          <div className="absolute inset-x-0 bottom-0 p-4">
            <h3 className="text-base font-bold text-white">{item.title}</h3>
            <p className="mt-1 text-xs text-white/65">{episode ? `${episode.title} · ` : ""}{formatClock(remaining)} باقی‌مانده</p>
          </div>
          <WatchProgress value={percent} className="absolute inset-x-0 bottom-0 h-1 rounded-none" />
        </div>
      </Link>
      <button type="button" onClick={remove} className="absolute end-3 top-3 z-20 flex size-8 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white/75 opacity-0 backdrop-blur-md transition-all hover:bg-danger hover:text-white focus-visible:opacity-100 group-hover:opacity-100" aria-label="حذف از ادامه تماشا">
        <Trash2 className="size-3.5" />
      </button>
    </article>
  );
}
