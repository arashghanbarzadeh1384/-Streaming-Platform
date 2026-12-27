"use client";

import { useMemo, useState } from "react";
import { Filter, Grid2X2, List, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ContentGrid } from "@/components/streaming/content-grid";
import { ContentListRow } from "@/features/catalog/content-list-row";
import { useAppStore } from "@/stores/app-store";
import { formatNumber } from "@/lib/formatters";
import type { ContentType } from "@/types";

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

export function BrowseContent({ initial }: BrowseContentProps) {
  const titles = useAppStore((state) => state.titles);
  const genres = useAppStore((state) => state.genres);
  const categories = useAppStore((state) => state.categories);
  const collections = useAppStore((state) => state.collections);
  const [query, setQuery] = useState(initial.query ?? "");
  const [type, setType] = useState(initial.type ?? "all");
  const [genre, setGenre] = useState(initial.genre ?? "all");
  const [year, setYear] = useState(initial.year ?? "all");
  const [rating, setRating] = useState(initial.rating ?? "all");
  const [sort, setSort] = useState(initial.sort ?? "popular");
  const [category, setCategory] = useState(initial.category ?? "all");
  const [collection, setCollection] = useState(initial.collection ?? "all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const years = useMemo(() => Array.from(new Set(titles.map((title) => title.releaseYear))).sort((a, b) => b - a), [titles]);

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

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const activeFilters = [type !== "all", genre !== "all", year !== "all", rating !== "all", category !== "all", collection !== "all"].filter(Boolean).length;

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
        <p className="mt-3 text-sm leading-7 text-muted">میان {formatNumber(titles.filter((item) => item.status === "published").length)} فیلم و سریال جست‌وجو کنید، فیلتر بگذارید و دقیقاً همان چیزی را پیدا کنید که امشب می‌خواهید.</p>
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
            <SelectContent><SelectItem value="all">همه ژانرها</SelectItem>{genres.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={year} onValueChange={(value) => updateFilter(setYear, value)}>
            <SelectTrigger><SelectValue placeholder="سال انتشار" /></SelectTrigger>
            <SelectContent><SelectItem value="all">همه سال‌ها</SelectItem>{years.map((item) => <SelectItem key={item} value={String(item)}>{formatNumber(item)}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={rating} onValueChange={(value) => updateFilter(setRating, value)}>
            <SelectTrigger><SelectValue placeholder="حداقل امتیاز" /></SelectTrigger>
            <SelectContent><SelectItem value="all">هر امتیازی</SelectItem><SelectItem value="8.5">۸.۵ به بالا</SelectItem><SelectItem value="8">۸ به بالا</SelectItem><SelectItem value="7.5">۷.۵ به بالا</SelectItem></SelectContent>
          </Select>
          <Select value={category} onValueChange={(value) => updateFilter(setCategory, value)}>
            <SelectTrigger><SelectValue placeholder="دسته‌بندی" /></SelectTrigger>
            <SelectContent><SelectItem value="all">همه دسته‌ها</SelectItem>{categories.filter((item) => item.active).map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={collection} onValueChange={(value) => updateFilter(setCollection, value)}>
            <SelectTrigger><SelectValue placeholder="مجموعه" /></SelectTrigger>
            <SelectContent><SelectItem value="all">همه مجموعه‌ها</SelectItem>{collections.filter((item) => item.visible).map((item) => <SelectItem key={item.id} value={item.id}>{item.title}</SelectItem>)}</SelectContent>
          </Select>
        </div>

        {(activeFilters > 0 || query) && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <span className="text-xs text-muted">فیلترهای فعال:</span>
            {query && <Badge variant="secondary">جست‌وجو: {query}</Badge>}
            {type !== "all" && <Badge variant="secondary">{type === "movie" ? "فیلم" : "سریال"}</Badge>}
            {genre !== "all" && <Badge variant="secondary">{genres.find((item) => item.id === genre)?.name}</Badge>}
            {year !== "all" && <Badge variant="secondary">{formatNumber(Number(year))}</Badge>}
            {rating !== "all" && <Badge variant="secondary">امتیاز {rating}+</Badge>}
            {category !== "all" && <Badge variant="secondary">{categories.find((item) => item.id === category)?.name}</Badge>}
            {activeCollection && <Badge variant="secondary">{activeCollection.title}</Badge>}
            <Button variant="link" size="sm" onClick={reset}><RotateCcw /> پاک کردن همه</Button>
          </div>
        )}
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted"><strong className="text-foreground">{formatNumber(filtered.length)}</strong> عنوان پیدا شد</p>
        <div className="flex rounded-lg border border-border bg-surface-2 p-1 sm:hidden">
          <Button variant={view === "grid" ? "default" : "ghost"} size="icon-sm" onClick={() => setView("grid")} aria-label="نمایش شبکه‌ای"><Grid2X2 /></Button>
          <Button variant={view === "list" ? "default" : "ghost"} size="icon-sm" onClick={() => setView("list")} aria-label="نمایش فهرستی"><List /></Button>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={Search} title="چیزی با این فیلترها پیدا نشد" description="فیلترها را کمی بازتر کنید یا جست‌وجو را پاک کنید تا دوباره همه عنوان‌ها را ببینید." action={<Button onClick={reset}><RotateCcw /> بازنشانی فیلترها</Button>} />
      ) : view === "grid" ? (
        <ContentGrid items={visible} />
      ) : (
        <div className="grid gap-3">{visible.map((item) => <ContentListRow key={item.id} item={item} />)}</div>
      )}

      <Pagination page={safePage} totalPages={totalPages} onPageChange={(next) => { setPage(next); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="mt-10" />
    </div>
  );
}
