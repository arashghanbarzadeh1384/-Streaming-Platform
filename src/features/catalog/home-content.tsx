"use client";

import { useEffect, useMemo, useState } from "react";
import { ContentImage as Image } from "@/components/shared/content-image";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeading } from "@/components/shared/section-heading";
import { HeroBanner } from "@/components/streaming/hero-banner";
import { ContentCarousel } from "@/components/streaming/content-carousel";
import { ContinueWatchingCarousel } from "@/features/catalog/continue-watching-carousel";
import { mapTmdbPreview, tmdbGenreName } from "@/features/catalog/tmdb-mapper";
import { useAppStore } from "@/stores/app-store";
import { isApiEnabled } from "@/lib/api/config";
import { ApiError } from "@/lib/api/types";
import { formatNumber } from "@/lib/formatters";
import { apiTmdbService } from "@/services/api/tmdb-service";
import type { TmdbHomeSections, TmdbPage, TmdbTitlePreview } from "@/services/interfaces/tmdb-service";
import type { Title } from "@/types";

function mapPage(page: TmdbPage<TmdbTitlePreview>): Title[] {
  return page.items.map(mapTmdbPreview);
}

function uniqueById(items: Title[]): Title[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function buildLiveSections(data: TmdbHomeSections) {
  const trending = mapPage(data.trending);
  const movies = mapPage(data.popularMovies);
  const series = mapPage(data.popularTv);
  const topMovies = mapPage(data.topRatedMovies);
  const topSeries = mapPage(data.topRatedTv);
  const upcoming = mapPage(data.upcomingMovies);
  const hero = uniqueById([...trending, ...topMovies]).slice(0, 5);

  const all = uniqueById([...trending, ...movies, ...series, ...topMovies, ...topSeries, ...upcoming]);
  const byGenre = new Map<string, Title[]>();
  for (const item of all) {
    for (const genreId of item.genres) {
      const list = byGenre.get(genreId) ?? [];
      list.push(item);
      byGenre.set(genreId, list);
    }
  }
  const genreRows = [...byGenre.entries()]
    .filter(([, items]) => items.length >= 4)
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 3)
    .map(([genreId, items]) => ({
      id: genreId.replace("tmdb-genre-", ""),
      name: tmdbGenreName(Number(genreId.replace("tmdb-genre-", ""))),
      items: items.slice(0, 10),
    }));

  return { trending, movies, series, topMovies, topSeries, upcoming, hero, genreRows };
}

function HomeSkeleton() {
  return (
    <>
      <div className="relative min-h-[70svh] overflow-hidden bg-surface">
        <Skeleton className="absolute inset-0 rounded-none" />
      </div>
      <div className="container-page relative z-10 -mt-4 space-y-12 pb-8">
        {Array.from({ length: 3 }).map((_, row) => (
          <div key={row} className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <Skeleton className="h-6 w-44" />
                <Skeleton className="h-3 w-64" />
              </div>
              <Skeleton className="h-8 w-20" />
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, card) => (
                <div key={card} className="space-y-2">
                  <Skeleton className="aspect-[2/3] w-full rounded-xl" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export function HomeContent() {
  const allTitles = useAppStore((state) => state.titles);
  const collections = useAppStore((state) => state.collections);
  const progress = useAppStore((state) => state.progress);
  const genres = useAppStore((state) => state.genres);
  const settings = useAppStore((state) => state.settings);

  const [tmdb, setTmdb] = useState<TmdbHomeSections | null>(null);
  const [tmdbLoading, setTmdbLoading] = useState(() => isApiEnabled());
  const [tmdbError, setTmdbError] = useState<string | null>(null);

  useEffect(() => {
    if (!isApiEnabled()) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = await apiTmdbService.home();
        if (!cancelled) setTmdb(data);
      } catch (caught) {
        if (!cancelled) {
          setTmdbError(
            caught instanceof ApiError ? caught.message : "دریافت داده‌های زنده TMDB ناموفق بود.",
          );
        }
      } finally {
        if (!cancelled) setTmdbLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const live = useMemo(() => (tmdb ? buildLiveSections(tmdb) : null), [tmdb]);

  const titles = allTitles.filter((title) => title.status === "published");
  const visible = (id: string) => settings.homepageSections.find((section) => section.id === id)?.visible ?? true;
  const featured = titles.filter((title) => title.featured).sort((a, b) => b.trendingScore - a.trendingScore);
  const localTrending = [...titles].sort((a, b) => b.trendingScore - a.trendingScore).slice(0, 12);
  const localMovies = titles.filter((title) => title.type === "movie").sort((a, b) => b.popularity - a.popularity).slice(0, 12);
  const localSeries = titles.filter((title) => title.type === "series").sort((a, b) => b.popularity - a.popularity).slice(0, 10);
  const localRecent = [...titles].sort((a, b) => b.releaseYear - a.releaseYear || b.createdAt.localeCompare(a.createdAt)).slice(0, 12);
  const localRecommended = [...titles].sort((a, b) => b.rating * 0.7 + b.trendingScore * 0.3 - (a.rating * 0.7 + a.trendingScore * 0.3)).slice(0, 12);
  const localExclusive = titles.filter((title) => title.exclusive).sort((a, b) => b.trendingScore - a.trendingScore);
  const progressMap = Object.fromEntries(progress.map((entry) => [entry.titleId, Math.round((entry.progressSeconds / Math.max(1, entry.durationSeconds)) * 100)]));
  const continueItems = progress
    .map((entry) => ({ title: allTitles.find((title) => title.id === entry.titleId), progress: entry }))
    .filter((entry): entry is { title: (typeof allTitles)[number]; progress: (typeof progress)[number] } => Boolean(entry.title && entry.title.status === "published"))
    .slice(0, 8);
  const collectionCards = collections.filter((collection) => collection.visible).sort((a, b) => a.order - b.order).slice(0, 5);
  const localGenreRows = genres
    .map((genre) => ({ id: genre.id, name: genre.name, items: titles.filter((title) => title.genres.includes(genre.id)).sort((a, b) => b.popularity - a.popularity).slice(0, 10) }))
    .filter((row) => row.items.length >= 4)
    .slice(0, 3);

  const genreRows = live ? live.genreRows : localGenreRows;

  if (tmdbLoading && !live) return <HomeSkeleton />;

  return (
    <>
      <HeroBanner featured={live ? live.hero : featured.length > 0 ? featured : titles.slice(0, 3)} />

      <div className="container-page relative z-10 -mt-4 space-y-14 pb-8 sm:space-y-16">
        {tmdbError && (
          <p className="rounded-xl border border-border bg-surface/70 px-4 py-3 text-xs leading-6 text-muted">
            داده‌های زنده TMDB در دسترس نیست؛ فعلاً کاتالوگ محلی نمایش داده می‌شود.
          </p>
        )}
        {visible("continue") && continueItems.length > 0 && <ContinueWatchingCarousel items={continueItems} />}
        {visible("trending") && (
          <ContentCarousel
            title="داغ‌ترین‌های این هفته"
            subtitle="آثاری که همین حالا همه درباره‌شان حرف می‌زنند."
            href="/browse?sort=popular"
            items={live ? live.trending : localTrending}
            progressByTitle={progressMap}
          />
        )}
        {visible("movies") && (
          <ContentCarousel
            title="فیلم‌های محبوب"
            subtitle="منتخبی از فیلم‌های پرمخاطب."
            href="/browse?type=movie&sort=popular"
            items={live ? live.movies : localMovies}
            progressByTitle={progressMap}
          />
        )}
        {visible("series") && (
          <ContentCarousel
            title="سریال‌های محبوب"
            subtitle="قصه‌هایی که تا قسمت آخر رهایتان نمی‌کنند."
            href="/browse?type=series&sort=popular"
            items={live ? live.series : localSeries}
            progressByTitle={progressMap}
          />
        )}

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

        {visible("recent") && (
          <ContentCarousel
            title={live ? "به‌زودی در سینماها" : "تازه‌های پرده"}
            subtitle={live ? "فیلم‌های پیش‌رو که TMDB معرفی می‌کند." : "جدیدترین فیلم‌ها و سریال‌هایی که اضافه شده‌اند."}
            href="/browse?sort=newest"
            items={live ? live.upcoming : localRecent}
            progressByTitle={progressMap}
          />
        )}
        {visible("recommended") && (
          <ContentCarousel
            title={live ? "برترین فیلم‌های تاریخ" : "پیشنهاد پرده برای شما"}
            subtitle={live ? "بر اساس امتیاز واقعی کاربران TMDB." : "بر اساس سلیقه پروفایل فعلی و محبوبیت آثار."}
            href="/browse?sort=rating"
            items={live ? live.topMovies : localRecommended}
            progressByTitle={progressMap}
          />
        )}
        {live && live.topSeries.length > 0 && (
          <ContentCarousel
            title="برترین سریال‌ها"
            subtitle="سریال‌هایی با بالاترین امتیاز در TMDB."
            href="/browse?type=series&sort=rating"
            items={live.topSeries}
            progressByTitle={progressMap}
          />
        )}
        {!live && visible("exclusive") && (
          <ContentCarousel title="پرده اورجینال" subtitle="قصه‌هایی که فقط در پرده ساخته می‌شوند." href="/browse?category=cat-originals" items={localExclusive} progressByTitle={progressMap} />
        )}

        {genreRows.map((genre) => (
          <ContentCarousel key={genre.id} title={`برترین‌های ${genre.name}`} subtitle="بر اساس محبوبیت و امتیاز." href={`/browse?genre=${encodeURIComponent(genre.id)}`} items={genre.items} progressByTitle={progressMap} />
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
