"use client";

import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/shared/section-heading";
import { ContinueWatchingCard } from "@/components/streaming/continue-watching-card";
import type { Title, WatchProgress } from "@/types";

export function ContinueWatchingCarousel({ items }: { items: { title: Title; progress: WatchProgress }[] }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ direction: "rtl", align: "start", containScroll: "trimSnaps" });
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
    <section aria-labelledby="continue-watching-heading">
      <SectionHeading
        title="ادامه تماشا"
        subtitle="از همان‌جایی که رها کردید برگردید."
        href="/continue-watching"
        action={
          <div className="flex items-center gap-1.5">
            <Button variant="secondary" size="icon-sm" onClick={() => emblaApi?.scrollPrev()} disabled={!canPrev} aria-label="موارد قبلی"><ChevronRight /></Button>
            <Button variant="secondary" size="icon-sm" onClick={() => emblaApi?.scrollNext()} disabled={!canNext} aria-label="موارد بعدی"><ChevronLeft /></Button>
          </div>
        }
      />
      <div className="overflow-hidden" ref={emblaRef} dir="rtl">
        <div className="-mx-2 flex touch-pan-y">
          {items.map(({ title, progress }) => (
            <div key={title.id} className="min-w-0 shrink-0 basis-[88%] px-2 sm:basis-[54%] lg:basis-[36%] xl:basis-[31%]">
              <ContinueWatchingCard item={title} progress={progress} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
