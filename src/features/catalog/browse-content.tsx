"use client";

import { useEffect, useMemo, useState } from "react";
import { Filter, Grid2X2, List, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ContentGrid } from "@/components/streaming/content-grid";
import { ContentListRow } from "@/features/catalog/content-list-row";
import { mapTmdbPreview } from "@/features/catalog/tmdb-mapper";
import { useAppStore } from "@/stores/app-store";
import { isApiEnabled } from "@/lib/api/config";
import { ApiError } from "@/lib/api/types";
import { formatNumber } from "@/lib/formatters";
import { apiTmdbService } from "@/services/api/tmdb-service";
import type { TmdbGenre, TmdbPageMeta, TmdbTitlePreview } from "@/services/interfaces/tmdb-service";
import type { ContentType, Title } from "@/types";

export interface BrowseInitialFilters {
  query?: string;
  type?: string;
  genre?: string;
  year?: string;
  rating?: string;
  sort?: string;
  category?: string;
  collection?: string;
}

interface BrowseContentProps {
  initial: BrowseInitialFilters;
}

const PAGE_SIZE = 12;
const TMDB_PAGE_SIZE = 20;

function normalizeGenre(value: string | undefined): string {
  if (!value) return "all";
  return value.startsWith("tmdb-genre-") ? value.slice("tmdb-genre-".length) : value;
}

export function BrowseContent({ initial }: BrowseContentProps) {
  const titles = useAppStore((state) => state.titles);
  const genres = useAppStore((state) => state.genres);
  const categories = useAppStore((state) => state.categories);
  const collections = useAppStore((state) => state.collections);
  const [query, setQuery] = useState(initial.query ?? "");
  const [type, setType] = useState(initial.type ?? "all");
  const [genre, setGenre] = useState(normalizeGenre(initial.genre));
  const [year, setYear] = useState(initial.year ?? "all");
  const [rating, setRating] = useState(initial.rating ?? "all");
  const [sort, setSort] = useState(initial.sort ?? "popular");
  const [category, setCategory] = useState(initial.category ?? "all");
  const [collection, setCollection] = useState(initial.collection ?? "all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [liveGenres, setLiveGenres] = useState<TmdbGenre[]>([]);
  const [liveData, setLiveData] = useState<{ key: string; items: Title[]; meta: TmdbPageMeta } | null>(null);
  const [liveError, setLiveError] = useState<{ key: string; message: string } | null>(null);

  const apiEnabled = isApiEnabled();
  const genreIsLocal = genre !== "all" && !/^\d+$/.test(genre);
  const localOnly = collection !== "all" || category !== "all" || genreIsLocal;
  const liveEnabled = apiEnabled && !localOnly;
  const requestKey = `${query.trim()}|${type}|${genre}|${year}|${rating}|${sort}|${page}`;

  useEffect(() => {
    if (!apiEnabled) return;
    let cancelled = false;
    void (async () => {
      try {
        const [movieGenres, tvGenres] = await Promise.all([
          apiTmdbService.genres("movie"),
          apiTmdbService.genres("tv"),
        ]);
        if (cancelled) return;
        const merged = new Map<number, string>();
        for (const entry of [...movieGenres, ...tvGenres]) {
          if (!merged.has(entry.id)) merged.set(entry.id, entry.name);
        }
        setLiveGenres([...merged.entries()].map(([id, name]) => ({ id, name })));
      } catch {
        // Keep the local genre list as a graceful fallback.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiEnabled]);

  useEffect(() => {
    if (!liveEnabled) return;
    let cancelled = false;
    const numericGenre = /^\d+$/.test(genre) ? Number(genre) : undefined;
    const numericYear = year !== "all" ? Number(year) : undefined;
    const numericRating = rating !== "all" ? Number(rating) : undefined;
    const cleanQuery = query.trim();

    const timer = window.setTimeout(
      () => {
        void (async () => {
          try {
            let items: TmdbTitlePreview[] = [];
            let meta: TmdbPageMeta = { page: 1, pageSize: TMDB_PAGE_SIZE, total: 0, totalPages: 1 };
            if (cleanQuery) {
              const result = await apiTmdbService.search({
                q: cleanQuery,
                type: type === "all" ? "multi" : (type as "movie" | "series"),
                page,
              });
              items = result.items;
              meta = result.meta;
            } else if (type === "all") {
              const [movies, series] = await Promise.all([
                apiTmdbService.discover({
                  type: "movie",
                  genre: numericGenre,
                  year: numericYear,
                  minRating: numericRating,
                  sort: sort as "popular" | "rating" | "newest" | "title",
                  page,
                }),
                apiTmdbService.discover({
                  type: "series",
                  genre: numericGenre,
                  year: numericYear,
                  minRating: numericRating,
                  sort: sort as "popular" | "rating" | "newest" | "title",
                  page,
                }),
              ]);
              items = [...movies.items, ...series.items].sort((a, b) => b.popularity - a.popularity);
              meta = {
                page,
                pageSize: TMDB_PAGE_SIZE,
                total: movies.meta.total + series.meta.total,
                totalPages: Math.max(movies.meta.totalPages, series.meta.totalPages),
              };
            } else {
              const result = await apiTmdbService.discover({
                type: type as "movie" | "series",
                genre: numericGenre,
                year: numericYear,
                minRating: numericRating,
                sort: sort as "popular" | "rating" | "newest" | "title",
                page,
              });
              items = result.items;
              meta = result.meta;
            }
            if (cancelled) return;
            setLiveData({ key: requestKey, items: items.map(mapTmdbPreview), meta });
          } catch (caught) {
            if (cancelled) return;
            setLiveData(null);
            setLiveError({
              key: requestKey,
              message: caught instanceof ApiError ? caught.message : "دریافت نتایج زنده TMDB ناموفق بود.",
            });
          }
        })();
      },
      cleanQuery ? 300 : 0,
    );

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [liveEnabled, query, type, genre, year, rating, sort, page, requestKey]);

  const years = useMemo(() => {
    if (liveEnabled) {
      const current = new Date().getFullYear();
      return Array.from({ length: current - 1979 }, (_, index) => current - index);
    }
    return Array.from(new Set(titles.map((title) => title.releaseYear))).sort((a, b) => b - a);
  }, [liveEnabled, titles]);

  const filtered = useMemo(() => {
    const cleanQuery = query.trim().toLocaleLowerCase("fa-IR");
    const selectedCollection = collections.find((item) => item.id === collection);
    const result = titles.filter((item) => {
      if (item.status !== "published") return false;
      if (cleanQuery && ![item.title, item.originalTitle, item.description, item.director, ...item.cast].join(" ").toLocaleLowerCase("fa-IR").includes(cleanQuery)) return false;
      if (type !== "all" && item.type !== (type as ContentType)) return false;
      if (genre !== "all" && !item.genres.includes(genre)) return false;
      if (year !== "all" && String(item.releaseYear) !== year) return false;
      if (rating !== "all" && item.rating < Number(rating)) return false;
      if (category !== "all" && !item.categories.includes(category)) return false;
      if (selectedCollection && !selectedCollection.titleIds.includes(item.id)) return false;
      return true;
    });
    const sorted = [...result];
    switch (sort) {
      case "rating": sorted.sort((a, b) => b.rating - a.rating); break;
      case "newest": sorted.sort((a, b) => b.releaseYear - a.releaseYear); break;
      case "title": sorted.sort((a, b) => a.title.localeCompare(b.title, "fa")); break;
      default: sorted.sort((a, b) => b.popularity - a.popularity);
    }
    return sorted;
  }, [titles, query, type, genre, year, rating, sort, category, collection, collections]);

  const localTotalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const localSafePage = Math.min(page, localTotalPages);
  const localVisible = filtered.slice((localSafePage - 1) * PAGE_SIZE, localSafePage * PAGE_SIZE);

  const live = liveEnabled && liveData?.key === requestKey ? liveData : null;
  const activeLiveError = liveError?.key === requestKey ? liveError.message : null;
  const usingLive = live !== null;
  const showSkeleton = liveEnabled && !usingLive && !activeLiveError;
  const displayItems = live ? live.items : localVisible;
  const totalPages = live ? live.meta.totalPages : localTotalPages;
  const safePage = live ? live.meta.page : localSafePage;
  const resultCount = live ? live.meta.total : filtered.length;
  const activeFilters = [type !== "all", genre !== "all", year !== "all", rating !== "all", category !== "all", collection !== "all"].filter(Boolean).length;
  const genreOptions = liveEnabled && liveGenres.length > 0
    ? liveGenres.map((entry) => ({ id: String(entry.id), name: entry.name }))
    : genres.map((entry) => ({ id: entry.id, name: entry.name }));

  function updateFilter(setter: (value: string) => void, value: string) {
    setter(value);
    setPage(1);
  }

  function reset() {
    setQuery("");
    setType("all");
    setGenre("all");
    setYear("all");
    setRating("all");
    setSort("popular");
    setCategory("all");
    setCollection("all");
    setPage(1);
  }

  const activeCollection = collections.find((item) => item.id === collection);

  return (
    <div className="container-page pb-12 pt-28">
      <div className="mb-8 max-w-2xl">
        <Badge variant="secondary" className="mb-3">کتابخانه پرده</Badge>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">کاوش در دنیای قصه‌ها</h1>
        <p className="mt-3 text-sm leading-7 text-muted">
          {liveEnabled
            ? "میان هزاران فیلم و سریال واقعی TMDB جست‌وجو کنید، فیلتر بگذارید و دقیقاً همان چیزی را پیدا کنید که امشب می‌خواهید."
            : <>میان {formatNumber(titles.filter((item) => item.status === "published").length)} فیلم و سریال جست‌وجو کنید، فیلتر بگذارید و دقیقاً همان چیزی را پیدا کنید که امشب می‌خواهید.</>}
        </p>
      </div>

      <div className="mb-6 rounded-2xl border border-border bg-surface/55 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="جست‌وجو در نتایج: نام، بازیگر، کارگردان..." className="ps-10" aria-label="جست‌وجو در نتایج" />
            {query && <button onClick={() => { setQuery(""); setPage(1); }} className="absolute end-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground" aria-label="پاک کردن"><X className="size-4" /></button>}
          </div>
          <div className="flex gap-2">
            <Select value={sort} onValueChange={(value) => updateFilter(setSort, value)}>
              <SelectTrigger className="w-40"><SlidersHorizontal className="size-4 text-muted" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="popular">محبوب‌ترین</SelectItem>
                <SelectItem value="rating">بیشترین امتیاز</SelectItem>
                <SelectItem value="newest">جدیدترین</SelectItem>
                <SelectItem value="title">ترتیب الفبا</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="secondary" onClick={() => setFiltersOpen((value) => !value)} className="lg:hidden"><Filter /> فیلترها {activeFilters > 0 && <Badge variant="solid" className="px-1.5">{formatNumber(activeFilters)}</Badge>}</Button>
            <div className="hidden rounded-lg border border-border bg-surface-2 p-1 sm:flex">
              <Button variant={view === "grid" ? "default" : "ghost"} size="icon-sm" onClick={() => setView("grid")} aria-label="نمایش شبکه‌ای"><Grid2X2 /></Button>
              <Button variant={view === "list" ? "default" : "ghost"} size="icon-sm" onClick={() => setView("list")} aria-label="نمایش فهرستی"><List /></Button>
            </div>
          </div>
        </div>

        <div className={`${filtersOpen ? "grid" : "hidden"} mt-4 gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid lg:grid-cols-3 xl:grid-cols-6`}>
          <Select value={type} onValueChange={(value) => updateFilter(setType, value)}>
            <SelectTrigger><SelectValue placeholder="نوع محتوا" /></SelectTrigger>
            <SelectContent><SelectItem value="all">همه انواع</SelectItem><SelectItem value="movie">فیلم</SelectItem><SelectItem value="series">سریال</SelectItem></SelectContent>
          </Select>
          <Select value={genre} onValueChange={(value) => updateFilter(setGenre, value)}>
            <SelectTrigger><SelectValue placeholder="ژانر" /></SelectTrigger>
            <SelectContent><SelectItem value="all">همه ژانرها</SelectItem>{genreOptions.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={year} onValueChange={(value) => updateFilter(setYear, value)}>
            <SelectTrigger><SelectValue placeholder="سال انتشار" /></SelectTrigger>
            <SelectContent><SelectItem value="all">همه سال‌ها</SelectItem>{years.map((item) => <SelectItem key={item} value={String(item)}>{formatNumber(item)}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={rating} onValueChange={(value) => updateFilter(setRating, value)}>
            <SelectTrigger><SelectValue placeholder="حداقل امتیاز" /></SelectTrigger>
            <SelectContent><SelectItem value="all">هر امتیازی</SelectItem><SelectItem value="8.5">۸.۵ به بالا</SelectItem><SelectItem value="8">۸ به بالا</SelectItem><SelectItem value="7.5">۷.۵ به بالا</SelectItem></SelectContent>
          </Select>
          {!liveEnabled && (
            <>
              <Select value={category} onValueChange={(value) => updateFilter(setCategory, value)}>
                <SelectTrigger><SelectValue placeholder="دسته‌بندی" /></SelectTrigger>
                <SelectContent><SelectItem value="all">همه دسته‌ها</SelectItem>{categories.filter((item) => item.active).map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={collection} onValueChange={(value) => updateFilter(setCollection, value)}>
                <SelectTrigger><SelectValue placeholder="مجموعه" /></SelectTrigger>
                <SelectContent><SelectItem value="all">همه مجموعه‌ها</SelectItem>{collections.filter((item) => item.visible).map((item) => <SelectItem key={item.id} value={item.id}>{item.title}</SelectItem>)}</SelectContent>
              </Select>
            </>
          )}
        </div>

        {(activeFilters > 0 || query) && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <span className="text-xs text-muted">فیلترهای فعال:</span>
            {query && <Badge variant="secondary">جست‌وجو: {query}</Badge>}
            {type !== "all" && <Badge variant="secondary">{type === "movie" ? "فیلم" : "سریال"}</Badge>}
            {genre !== "all" && <Badge variant="secondary">{genreOptions.find((item) => item.id === genre)?.name ?? genre}</Badge>}
            {year !== "all" && <Badge variant="secondary">{formatNumber(Number(year))}</Badge>}
            {rating !== "all" && <Badge variant="secondary">امتیاز {rating}+</Badge>}
            {category !== "all" && <Badge variant="secondary">{categories.find((item) => item.id === category)?.name}</Badge>}
            {activeCollection && <Badge variant="secondary">{activeCollection.title}</Badge>}
            <Button variant="link" size="sm" onClick={reset}><RotateCcw /> پاک کردن همه</Button>
          </div>
        )}
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          <strong className="text-foreground">{formatNumber(resultCount)}</strong> عنوان پیدا شد
          {liveEnabled && <span className="ms-2 text-[11px] text-muted-2">· داده زنده TMDB</span>}
        </p>
        <div className="flex rounded-lg border border-border bg-surface-2 p-1 sm:hidden">
          <Button variant={view === "grid" ? "default" : "ghost"} size="icon-sm" onClick={() => setView("grid")} aria-label="نمایش شبکه‌ای"><Grid2X2 /></Button>
          <Button variant={view === "list" ? "default" : "ghost"} size="icon-sm" onClick={() => setView("list")} aria-label="نمایش فهرستی"><List /></Button>
        </div>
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
      ) : displayItems.length === 0 ? (
        <EmptyState icon={Search} title="چیزی با این فیلترها پیدا نشد" description="فیلترها را کمی بازتر کنید یا جست‌وجو را پاک کنید تا دوباره همه عنوان‌ها را ببینید." action={<Button onClick={reset}><RotateCcw /> بازنشانی فیلترها</Button>} />
      ) : view === "grid" ? (
        <ContentGrid items={displayItems} />
      ) : (
        <div className="grid gap-3">{displayItems.map((item) => <ContentListRow key={item.id} item={item} />)}</div>
      )}

      <Pagination page={safePage} totalPages={totalPages} onPageChange={(next) => { setPage(next); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="mt-10" />
    </div>
  );
}
