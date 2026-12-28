"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock3, Search, Sparkles, Trash2, TrendingUp, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeading } from "@/components/shared/section-heading";
import { ContentGrid } from "@/components/streaming/content-grid";
import { mapTmdbPreview } from "@/features/catalog/tmdb-mapper";
import { useAppStore } from "@/stores/app-store";
import { isApiEnabled } from "@/lib/api/config";
import { ApiError } from "@/lib/api/types";
import { formatNumber } from "@/lib/formatters";
import { apiTmdbService } from "@/services/api/tmdb-service";
import type { Title } from "@/types";

export function SearchContent({ initialQuery = "" }: { initialQuery?: string }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const deferredQuery = useDeferredValue(query.trim().toLocaleLowerCase("fa-IR"));
  const titles = useAppStore((state) => state.titles.filter((item) => item.status === "published"));
  const history = useAppStore((state) => state.searchHistory);
  const addSearch = useAppStore((state) => state.addSearch);
  const clearHistory = useAppStore((state) => state.clearSearchHistory);

  const apiEnabled = isApiEnabled();
  const [liveData, setLiveData] = useState<{ query: string; items: Title[] } | null>(null);
  const [liveError, setLiveError] = useState<{ query: string; message: string } | null>(null);
  const [liveTrending, setLiveTrending] = useState<Title[]>([]);

  useEffect(() => {
    if (!apiEnabled) return;
    let cancelled = false;
    void (async () => {
      try {
        const result = await apiTmdbService.trending({ window: "week", mediaType: "all", page: 1 });
        if (!cancelled) setLiveTrending(result.items.map(mapTmdbPreview));
      } catch {
        // Keep local suggestions when TMDB is unreachable.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiEnabled]);

  useEffect(() => {
    if (!apiEnabled || !deferredQuery) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const result = await apiTmdbService.search({ q: deferredQuery, type: "multi", page: 1 });
          if (cancelled) return;
          setLiveData({ query: deferredQuery, items: result.items.map(mapTmdbPreview) });
        } catch (caught) {
          if (cancelled) return;
          setLiveData(null);
          setLiveError({
            query: deferredQuery,
            message: caught instanceof ApiError ? caught.message : "جست‌وجوی زنده TMDB ناموفق بود.",
          });
        }
      })();
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [apiEnabled, deferredQuery]);

  const localResults = useMemo(() => {
    if (!deferredQuery) return [];
    return titles
      .filter((item) => [item.title, item.originalTitle, item.description, item.director, ...item.cast, ...item.languages].join(" ").toLocaleLowerCase("fa-IR").includes(deferredQuery))
      .sort((a, b) => b.popularity - a.popularity);
  }, [deferredQuery, titles]);

  const liveResults = liveData?.query === deferredQuery ? liveData.items : null;
  const activeLiveError = liveError?.query === deferredQuery ? liveError.message : null;
  const displayResults = liveResults ?? localResults;
  const movies = displayResults.filter((item) => item.type === "movie");
  const series = displayResults.filter((item) => item.type === "series");
  const suggestions = liveTrending.length > 0
    ? liveTrending.slice(0, 8)
    : [...titles].sort((a, b) => b.trendingScore - a.trendingScore).slice(0, 8);
  const hotSearches = liveTrending.length > 0
    ? liveTrending.slice(0, 6).map((item) => item.title)
    : ["تهران نیمه‌شب", "علمی تخیلی", "سریال جنایی", "عاشقانه", "کاوه", "سیگنال"];
  const showSkeleton = apiEnabled && deferredQuery.length > 0 && liveResults === null && !activeLiveError;

  function submit(value = query) {
    const clean = value.trim();
    if (!clean) return;
    addSearch(clean);
    setQuery(clean);
    router.replace(`/search?q=${encodeURIComponent(clean)}`);
  }

  function clear() {
    setQuery("");
    router.replace("/search");
  }

  return (
    <div className="container-page pb-12 pt-28">
      <div className="mx-auto max-w-3xl text-center">
        <Badge variant="secondary" className="mb-3">جست‌وجوی هوشمند</Badge>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">دنبال چه قصه‌ای هستید؟</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-muted">نام فیلم، سریال، بازیگر یا حال‌وهوای موردعلاقه‌تان را بنویسید؛ نتایج هم‌زمان با تایپ به‌روز می‌شوند.</p>
        <form onSubmit={(event) => { event.preventDefault(); submit(); }} className="relative mx-auto mt-7 max-w-2xl">
          <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
          <Input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="مثلاً: Inception، Breaking Bad، Dune..." className="h-14 rounded-2xl bg-surface-2 ps-12 pe-28 text-base shadow-xl" aria-label="جست‌وجو" />
          {query && <button type="button" onClick={clear} className="absolute end-24 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted hover:text-foreground" aria-label="پاک کردن"><X className="size-4" /></button>}
          <Button type="submit" className="absolute end-2 top-1/2 h-10 -translate-y-1/2">جست‌وجو</Button>
        </form>
      </div>

      {!query && (
        <div className="mx-auto mt-12 grid max-w-5xl gap-8 md:grid-cols-2">
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold"><Clock3 className="size-4 text-primary" /> جست‌وجوهای اخیر</h2>
              {history.length > 0 && <button onClick={clearHistory} className="inline-flex items-center gap-1 text-xs text-muted hover:text-danger"><Trash2 className="size-3.5" /> پاک کردن تاریخچه</button>}
            </div>
            {history.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {history.map((item) => <button key={item} onClick={() => submit(item)} className="rounded-xl border border-border bg-surface-2 px-4 py-2 text-sm text-muted transition-colors hover:border-primary/40 hover:text-foreground">{item}</button>)}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted">هنوز جست‌وجویی ثبت نشده است.</p>
            )}
          </section>
          <section>
            <h2 className="mb-4 flex items-center gap-2 text-sm font-bold"><TrendingUp className="size-4 text-primary" /> جست‌وجوهای داغ</h2>
            <div className="flex flex-wrap gap-2">
              {hotSearches.map((item) => (
                <button key={item} onClick={() => submit(item)} className="rounded-xl border border-border bg-surface-2 px-4 py-2 text-sm text-muted transition-colors hover:border-primary/40 hover:text-foreground">{item}</button>
              ))}
            </div>
          </section>
          <section className="md:col-span-2">
            <SectionHeading title={liveTrending.length > 0 ? "داغ‌ترین‌های TMDB" : "پیشنهادهای پرده"} subtitle="شاید یکی از این‌ها همان قصه امشب باشد." />
            <ContentGrid items={suggestions} />
          </section>
        </div>
      )}

      {query && (
        <div className="mt-10">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              نتایج برای <strong className="text-foreground">«{query}»</strong> · {formatNumber(displayResults.length)} عنوان
              {apiEnabled && liveResults !== null && <span className="ms-2 text-[11px] text-muted-2">· داده زنده TMDB</span>}
            </p>
            <Button variant="ghost" size="sm" onClick={clear}><X /> پاک کردن جست‌وجو</Button>
          </div>
          {activeLiveError && (
            <p className="mb-5 rounded-xl border border-border bg-surface/70 px-4 py-3 text-xs leading-6 text-muted">
              {activeLiveError} — نتایج کاتالوگ محلی نمایش داده می‌شود.
            </p>
          )}
          {showSkeleton ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {Array.from({ length: 10 }).map((_, index) => (
                <div key={index} className="space-y-2">
                  <Skeleton className="aspect-[2/3] w-full rounded-xl" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          ) : displayResults.length === 0 ? (
            <EmptyState icon={Search} title="نتیجه‌ای پیدا نشد" description="املای عبارت را بررسی کنید یا نام کارگردان، بازیگر یا ژانر دیگری را امتحان کنید." action={<Button variant="secondary" onClick={clear}>نمایش پیشنهادها</Button>} />
          ) : (
            <div className="space-y-14">
              {movies.length > 0 && (
                <section>
                  <SectionHeading title="فیلم‌ها" subtitle={`${formatNumber(movies.length)} فیلم مرتبط`} />
                  <ContentGrid items={movies} />
                </section>
              )}
              {series.length > 0 && (
                <section>
                  <SectionHeading title="سریال‌ها" subtitle={`${formatNumber(series.length)} سریال مرتبط`} />
                  <ContentGrid items={series} />
                </section>
              )}
              <div className="flex items-center justify-center gap-2 text-xs text-muted">
                <Sparkles className="size-3.5 text-primary" />
                {apiEnabled && liveResults !== null ? "جست‌وجوی زنده روی TMDB" : "جست‌وجوی زنده روی کاتالوگ محلی پرده"}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
