"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Check, Info, Plus, Play } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrailerModal } from "@/components/streaming/trailer-modal";
import { Rating } from "@/components/streaming/rating";
import { CONTENT_TYPE_LABELS } from "@/lib/constants";
import { formatDuration, formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";
import type { Title } from "@/types";

export function HeroBanner({ featured }: { featured: Title[] }) {
  const [index, setIndex] = useState(0);
  const watchlist = useAppStore((state) => state.watchlist);
  const toggleWatchlist = useAppStore((state) => state.toggleWatchlist);
  const genres = useAppStore((state) => state.genres);
  const safeIndex = index < featured.length ? index : 0;
  const item = featured[safeIndex] ?? featured[0];

  useEffect(() => {
    if (featured.length <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % featured.length), 9000);
    return () => window.clearInterval(timer);
  }, [featured.length]);

  if (!item) return null;
  const saved = watchlist.includes(item.id);
  const itemGenres = genres.filter((genre) => item.genres.includes(genre.id)).slice(0, 3);

  function toggle() {
    toggleWatchlist(item.id);
    toast.success(saved ? `«${item.title}» از لیست شما حذف شد.` : `«${item.title}» به لیست شما اضافه شد.`);
  }

  return (
    <section className="relative min-h-[88svh] overflow-hidden bg-black" aria-label="محتوای ویژه">
      <AnimatePresence mode="sync" initial={false}>
        <motion.div
          key={item.id}
          initial={{ opacity: 0, scale: 1.025 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0"
        >
          <Image src={item.backdrop} alt="" fill priority sizes="100vw" className="object-cover" />
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-l from-black/95 via-black/65 to-black/10" />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-black/45" />
      <div className="absolute inset-0 cinematic-grid opacity-30" />

      <div className="container-page relative flex min-h-[88svh] items-end pb-20 pt-36 sm:items-center sm:pb-24">
        <AnimatePresence mode="wait">
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="max-w-2xl text-white"
          >
            <div className="mb-5 flex flex-wrap items-center gap-2">
              {item.exclusive && <Badge className="border-primary/40 bg-primary/15 text-primary">✦ پرده اورجینال</Badge>}
              <Badge variant="dark">{CONTENT_TYPE_LABELS[item.type]}</Badge>
              <Badge variant="dark">{item.ageRating}</Badge>
              <Badge variant="dark">{item.quality}</Badge>
            </div>
            <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-primary">{item.originalTitle.toUpperCase()}</p>
            <h1 className="text-balance text-4xl font-black leading-[1.15] tracking-tight sm:text-6xl lg:text-7xl">{item.title}</h1>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/75">
              <Rating value={item.rating} className="text-white" showSource />
              <span>{formatNumber(item.releaseYear)}</span>
              <span>{item.type === "series" ? `${formatNumber(item.seasons?.length ?? 1)} فصل` : formatDuration(item.runtime)}</span>
              <span className="hidden text-white/40 sm:inline">|</span>
              <span className="text-white/65">{itemGenres.map((genre) => genre.name).join(" · ")}</span>
            </div>
            <p className="mt-5 max-w-xl text-pretty text-sm leading-8 text-white/75 sm:text-base">{item.description}</p>
            <div className="mt-8 flex flex-wrap items-center gap-2.5">
              <Button asChild size="lg" className="min-w-32">
                <Link href={`/watch/${item.id}`}><Play className="fill-current" /> تماشا</Link>
              </Button>
              <TrailerModal title={item.title} src={item.trailerUrl} />
              <Button asChild variant="glass" size="lg">
                <Link href={`/title/${item.slug}`}><Info /> اطلاعات بیشتر</Link>
              </Button>
              <Button variant="glass" size="icon-lg" onClick={toggle} aria-label={saved ? "حذف از لیست من" : "افزودن به لیست من"}>
                {saved ? <Check className="text-primary" /> : <Plus />}
              </Button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {featured.length > 1 && (
        <div className="container-page absolute inset-x-0 bottom-7 z-10 flex items-center gap-2">
          {featured.map((entry, entryIndex) => (
            <button
              key={entry.id}
              onClick={() => setIndex(entryIndex)}
              className={cn("h-1.5 rounded-full transition-all duration-300", entryIndex === safeIndex ? "w-10 bg-primary" : "w-4 bg-white/30 hover:bg-white/60")}
              aria-label={`نمایش ${entry.title}`}
              aria-current={entryIndex === safeIndex ? "true" : undefined}
            />
          ))}
          <span className="ms-auto hidden text-[11px] font-medium text-white/45 sm:block">{formatNumber(safeIndex + 1)} / {formatNumber(featured.length)}</span>
        </div>
      )}
    </section>
  );
}
