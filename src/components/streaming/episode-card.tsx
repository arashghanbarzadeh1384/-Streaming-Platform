"use client";

import { ContentImage as Image } from "@/components/shared/content-image";
import Link from "next/link";
import { Clock3, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { WatchProgress } from "@/components/streaming/watch-progress";
import { formatDuration, formatNumber } from "@/lib/formatters";
import type { Episode, Title } from "@/types";

interface EpisodeCardProps {
  title: Title;
  episode: Episode;
  progress?: number;
  /** When provided, playback is triggered by this handler instead of a direct link. */
  onPlay?: () => void;
}

export function EpisodeCard({ title, episode, progress, onPlay }: EpisodeCardProps) {
  const thumbClassName = "relative aspect-video overflow-hidden rounded-xl bg-surface-2";
  const thumbInner = (
    <>
      <Image src={episode.thumbnail} alt={`تصویر قسمت ${episode.number}`} fill sizes="(max-width: 640px) 100vw, 220px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
      <div className="absolute inset-0 bg-black/20 transition-colors group-hover:bg-black/35" />
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-white/90 text-black opacity-0 shadow-xl transition-all group-hover:opacity-100"><Play className="size-4 fill-current ps-0.5" /></span>
      </span>
      {progress !== undefined && <WatchProgress value={progress} className="absolute inset-x-0 bottom-0 h-1 rounded-none" />}
    </>
  );
  return (
    <article className="group grid gap-4 rounded-2xl border border-border bg-surface/55 p-3 transition-colors hover:border-border-strong hover:bg-surface-2 sm:grid-cols-[220px_1fr] sm:p-4">
      {onPlay ? (
        <button type="button" onClick={onPlay} className={thumbClassName} aria-label={`پخش قسمت ${episode.number}`}>
          {thumbInner}
        </button>
      ) : (
        <Link href={`/watch/${title.id}?episode=${episode.id}`} className={thumbClassName}>
          {thumbInner}
        </Link>
      )}
      <div className="min-w-0 py-1">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge variant="secondary">قسمت {formatNumber(episode.number)}</Badge>
            <span className="inline-flex items-center gap-1 text-[11px] text-muted"><Clock3 className="size-3" /> {formatDuration(episode.duration)}</span>
          </div>
          <span className="text-[11px] text-muted-2">{formatNumber(Number(episode.releaseDate.slice(0, 4)))}</span>
        </div>
        <h3 className="mt-2 text-base font-bold transition-colors group-hover:text-primary">{episode.title}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-muted">{episode.description}</p>
        {onPlay ? (
          <button type="button" onClick={onPlay} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
            <Play className="size-3.5 fill-current" /> پخش قسمت
          </button>
        ) : (
          <Link href={`/watch/${title.id}?episode=${episode.id}`} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
            <Play className="size-3.5 fill-current" /> پخش قسمت
          </Link>
        )}
      </div>
    </article>
  );
}
