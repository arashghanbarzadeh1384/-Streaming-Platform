"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/shared/section-heading";
import { HeroBanner } from "@/components/streaming/hero-banner";
import { ContentCarousel } from "@/components/streaming/content-carousel";
import { ContinueWatchingCarousel } from "@/features/catalog/continue-watching-carousel";
import { useAppStore } from "@/stores/app-store";
import { formatNumber } from "@/lib/formatters";

export function HomeContent() {
  const allTitles = useAppStore((state) => state.titles);
  const collections = useAppStore((state) => state.collections);
  const progress = useAppStore((state) => state.progress);
  const genres = useAppStore((state) => state.genres);
  const settings = useAppStore((state) => state.settings);
  const titles = allTitles.filter((title) => title.status === "published");
  const visible = (id: string) => settings.homepageSections.find((section) => section.id === id)?.visible ?? true;
  const featured = titles.filter((title) => title.featured).sort((a, b) => b.trendingScore - a.trendingScore);
  const trending = [...titles].sort((a, b) => b.trendingScore - a.trendingScore).slice(0, 12);
  const movies = titles.filter((title) => title.type === "movie").sort((a, b) => b.popularity - a.popularity).slice(0, 12);
  const series = titles.filter((title) => title.type === "series").sort((a, b) => b.popularity - a.popularity).slice(0, 10);
  const recent = [...titles].sort((a, b) => b.releaseYear - a.releaseYear || b.createdAt.localeCompare(a.createdAt)).slice(0, 12);
  const recommended = [...titles].sort((a, b) => b.rating * 0.7 + b.trendingScore * 0.3 - (a.rating * 0.7 + a.trendingScore * 0.3)).slice(0, 12);
  const exclusive = titles.filter((title) => title.exclusive).sort((a, b) => b.trendingScore - a.trendingScore);
  const progressMap = Object.fromEntries(progress.map((entry) => [entry.titleId, Math.round((entry.progressSeconds / Math.max(1, entry.durationSeconds)) * 100)]));
  const continueItems = progress
    .map((entry) => ({ title: allTitles.find((title) => title.id === entry.titleId), progress: entry }))
    .filter((entry): entry is { title: (typeof allTitles)[number]; progress: (typeof progress)[number] } => Boolean(entry.title && entry.title.status === "published"))
    .slice(0, 8);
  const collectionCards = collections.filter((collection) => collection.visible).sort((a, b) => a.order - b.order).slice(0, 5);
  const genreRows = genres
    .map((genre) => ({ genre, items: titles.filter((title) => title.genres.includes(genre.id)).sort((a, b) => b.popularity - a.popularity).slice(0, 10) }))
    .filter((row) => row.items.length >= 4)
    .slice(0, 3);

  return (
    <>
      <HeroBanner featured={featured.length > 0 ? featured : titles.slice(0, 3)} />

      <div className="container-page relative z-10 -mt-4 space-y-14 pb-8 sm:space-y-16">
        {visible("continue") && continueItems.length > 0 && <ContinueWatchingCarousel items={continueItems} />}
        {visible("trending") && <ContentCarousel title="داغ‌ترین‌های این هفته" subtitle="آثاری که همین حالا همه درباره‌شان حرف می‌زنند." href="/browse?sort=popular" items={trending} progressByTitle={progressMap} />}
        {visible("movies") && <ContentCarousel title="فیلم‌های محبوب" subtitle="منتخبی از فیلم‌های پرمخاطب پرده." href="/browse?type=movie" items={movies} progressByTitle={progressMap} />}
        {visible("series") && <ContentCarousel title="سریال‌های محبوب" subtitle="قصه‌هایی که تا قسمت آخر رهایتان نمی‌کنند." href="/browse?type=series" items={series} progressByTitle={progressMap} />}

        {visible("collections") && collectionCards.length > 0 && (
          <section aria-labelledby="collections-heading">
            <SectionHeading title="مجموعه‌های منتخب" subtitle="دست‌چین‌شده توسط تیم تحریریه پرده." href="/browse" linkLabel="کاوش همه" />
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {collectionCards.map((collection, index) => (
                <Link
                  key={collection.id}
                  href={`/browse?collection=${collection.id}`}
                  className={`group relative min-h-52 overflow-hidden rounded-2xl border border-border bg-surface p-5 transition-all hover:-translate-y-1 hover:border-border-strong ${index === 0 ? "md:col-span-2 lg:col-span-2" : ""}`}
                >
                  <Image src={collection.image} alt="" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover opacity-55 transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-l from-black/90 via-black/55 to-black/10" />
                  <div className="relative flex h-full flex-col justify-end text-white">
                    <Badge variant="dark" className="mb-3 w-fit text-primary"><Sparkles className="size-3" /> مجموعه ویژه</Badge>
                    <h3 className="text-xl font-black sm:text-2xl">{collection.title}</h3>
                    <p className="mt-2 max-w-md text-sm leading-6 text-white/65">{collection.description}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">مشاهده مجموعه <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-1" /></span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {visible("recent") && <ContentCarousel title="تازه‌های پرده" subtitle="جدیدترین فیلم‌ها و سریال‌هایی که اضافه شده‌اند." href="/browse?sort=newest" items={recent} progressByTitle={progressMap} />}
        {visible("recommended") && <ContentCarousel title="پیشنهاد پرده برای شما" subtitle="بر اساس سلیقه پروفایل فعلی و محبوبیت آثار." href="/browse?sort=rating" items={recommended} progressByTitle={progressMap} />}
        {visible("exclusive") && <ContentCarousel title="پرده اورجینال" subtitle="قصه‌هایی که فقط در پرده ساخته می‌شوند." href="/browse?category=cat-originals" items={exclusive} progressByTitle={progressMap} />}

        {genreRows.map(({ genre, items }) => (
          <ContentCarousel key={genre.id} title={`برترین‌های ${genre.name}`} subtitle={genre.description} href={`/browse?genre=${genre.id}`} items={items} progressByTitle={progressMap} />
        ))}

        <section className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-l from-primary/15 via-surface to-secondary/10 p-7 sm:p-10">
          <div className="absolute -end-16 -top-24 size-72 rounded-full bg-primary/15 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <Badge className="mb-3">تجربه پریمیوم</Badge>
              <h2 className="text-2xl font-black sm:text-3xl">قصه بعدی‌ات را بی‌وقفه تماشا کن.</h2>
              <p className="mt-2 max-w-xl text-sm leading-7 text-muted">کیفیت 4K HDR، چهار دستگاه هم‌زمان و دسترسی زودهنگام به اورجینال‌های پرده؛ همه در یک اشتراک.</p>
            </div>
            <div className="flex shrink-0 flex-col items-start gap-2 sm:flex-row sm:items-center">
              <span className="text-xs text-muted">شروع از {formatNumber(149_000)} تومان</span>
              <Button asChild size="lg"><Link href="/plans">مقایسه اشتراک‌ها <ArrowLeft /></Link></Button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
