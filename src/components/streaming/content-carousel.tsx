"use client";

import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/shared/section-heading";
import { MovieCard } from "@/components/streaming/movie-card";
import type { Title } from "@/types";

interface ContentCarouselProps {
  title: string;
  subtitle?: string;
  href?: string;
  items: Title[];
  progressByTitle?: Record<string, number>;
  emptyMessage?: string;
}

export function ContentCarousel({ title, subtitle, href, items, progressByTitle }: ContentCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ direction: "rtl", align: "start", containScroll: "trimSnaps", dragFree: true });
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    if (!emblaApi) return;
    setCanPrev(emblaApi.canScrollPrev());
    setCanNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    const frame = window.requestAnimationFrame(update);
    emblaApi.on("select", update).on("reInit", update);
    return () => {
      window.cancelAnimationFrame(frame);
      emblaApi.off("select", update).off("reInit", update);
    };
  }, [emblaApi, update]);

  if (items.length === 0) return null;

  return (
    <section aria-labelledby={`section-${title}`}>
      <SectionHeading
        title={title}
        subtitle={subtitle}
        href={href}
        action={
          <div className="flex items-center gap-1.5">
            <Button variant="secondary" size="icon-sm" onClick={() => emblaApi?.scrollPrev()} disabled={!canPrev} aria-label="موارد قبلی"><ChevronRight /></Button>
            <Button variant="secondary" size="icon-sm" onClick={() => emblaApi?.scrollNext()} disabled={!canNext} aria-label="موارد بعدی"><ChevronLeft /></Button>
          </div>
        }
      />
      <div className="overflow-hidden" ref={emblaRef} dir="rtl">
        <div className="-mx-2 flex touch-pan-y">
          {items.map((item, index) => (
            <div key={item.id} className="min-w-0 shrink-0 basis-[46%] px-2 sm:basis-[31%] md:basis-[24%] lg:basis-[19%] xl:basis-[16.3%]">
              <MovieCard item={item} priority={index < 3} progress={progressByTitle?.[item.id]} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
