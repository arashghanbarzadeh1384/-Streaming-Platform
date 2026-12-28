"use client";

import { useEffect, useState } from "react";
import { ContentImage as Image } from "@/components/shared/content-image";
import { useRouter } from "next/navigation";
import { Download, Globe, RefreshCw, Search, Star } from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiError } from "@/lib/api/types";
import { formatNumber } from "@/lib/formatters";
import { apiTmdbService } from "@/services/api/tmdb-service";
import type {
  TmdbGenre,
  TmdbPage,
  TmdbTitleDetails,
  TmdbTitlePreview,
} from "@/services/interfaces/tmdb-service";

type TabKey = "movies" | "tv" | "trending" | "search" | "genres";

const FALLBACK_POSTER = "/images/posters/poster-01.svg";

function errorMessage(caught: unknown, fallback: string): string {
  if (caught instanceof ApiError) return caught.message;
  return fallback;
}

function TmdbCard({ item, onImport }: { item: TmdbTitlePreview; onImport: () => void }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-border-strong">
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-surface-2">
        <Image
          src={item.posterUrl || FALLBACK_POSTER}
          alt={item.title}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/85 to-transparent p-2.5">
          <Badge variant="dark">{item.mediaType === "movie" ? "فیلم" : "سریال"}</Badge>
          {item.rating > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[11px] font-semibold text-white">
              <Star className="size-3 fill-amber-400 text-amber-400" />
              {item.rating.toFixed(1)}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-1 text-sm font-bold">{item.title}</h3>
        <p className="line-clamp-1 text-[11px] text-muted" dir="ltr">
          {item.originalTitle}
        </p>
        <p className="mt-0.5 text-[11px] text-muted-2">
          {item.releaseYear ? formatNumber(item.releaseYear) : "—"}
          {item.originalLanguage ? ` · ${item.originalLanguage.toUpperCase()}` : ""}
        </p>
        <Button size="sm" variant="secondary" className="mt-2 w-full" onClick={onImport}>
          <Download />
          افزودن به کتابخانه
        </Button>
      </div>
    </article>
  );
}

function CardSkeletons() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {Array.from({ length: 10 }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-xl border border-border bg-surface">
          <Skeleton className="aspect-[2/3] w-full rounded-none" />
          <div className="space-y-2 p-3">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-9 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TmdbDiscovery() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("movies");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<TmdbPage<TmdbTitlePreview> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [genres, setGenres] = useState<{ movie: TmdbGenre[]; tv: TmdbGenre[] } | null>(null);
  const [genresLoading, setGenresLoading] = useState(false);
  const [genresError, setGenresError] = useState<string | null>(null);
  const [genresReloadKey, setGenresReloadKey] = useState(0);

  const [target, setTarget] = useState<TmdbTitlePreview | null>(null);
  const [details, setDetails] = useState<TmdbTitleDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [selectedSeasons, setSelectedSeasons] = useState<number[]>([]);
  const [publish, setPublish] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim();
      setDebouncedQuery(next);
      setPage(1);
      if (next) {
        setLoading(true);
        setError(null);
      } else {
        setLoading(false);
        setData(null);
        setError(null);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (tab === "genres") return;
    if (tab === "search" && !debouncedQuery) return;

    let cancelled = false;
    const load = async () => {
      try {
        let result: TmdbPage<TmdbTitlePreview>;
        if (tab === "movies") result = await apiTmdbService.popularMovies(page);
        else if (tab === "tv") result = await apiTmdbService.popularTv(page);
        else if (tab === "trending") {
          result = await apiTmdbService.trending({ page, window: "week", mediaType: "all" });
        } else result = await apiTmdbService.search({ q: debouncedQuery, page, type: "multi" });
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      } catch (caught) {
        if (!cancelled) {
          setData(null);
          setError(errorMessage(caught, "دریافت اطلاعات از TMDB ناموفق بود."));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [tab, page, debouncedQuery, reloadKey]);

  useEffect(() => {
    if (tab !== "genres") return;
    let cancelled = false;
    const load = async () => {
      try {
        const [movie, tv] = await Promise.all([
          apiTmdbService.genres("movie"),
          apiTmdbService.genres("tv"),
        ]);
        if (!cancelled) {
          setGenres({ movie, tv });
          setGenresError(null);
        }
      } catch (caught) {
        if (!cancelled) {
          setGenresError(errorMessage(caught, "دریافت ژانرها از TMDB ناموفق بود."));
        }
      } finally {
        if (!cancelled) setGenresLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [tab, genresReloadKey]);

  function changeTab(next: TabKey) {
    setTab(next);
    setPage(1);
    setError(null);
    if (next === "genres") {
      setGenresLoading(true);
      setGenresError(null);
      return;
    }
    if (next === "search" && !debouncedQuery) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
  }

  function changePage(next: number) {
    setPage(next);
    setLoading(true);
  }

  function retry() {
    setLoading(true);
    setReloadKey((value) => value + 1);
  }

  function retryGenres() {
    setGenresLoading(true);
    setGenresReloadKey((value) => value + 1);
  }

  async function openImport(item: TmdbTitlePreview) {
    setTarget(item);
    setDetails(null);
    setSelectedSeasons([]);
    setPublish(false);
    if (item.mediaType !== "series") return;
    setDetailsLoading(true);
    try {
      const tv = await apiTmdbService.tvDetails(item.tmdbId);
      setDetails(tv);
      const regular = (tv.seasons ?? []).filter((season) => season.seasonNumber !== 0);
      const initial = regular.find((season) => season.seasonNumber === 1) ?? regular[0];
      setSelectedSeasons(initial ? [initial.seasonNumber] : []);
    } catch (caught) {
      toast.error(errorMessage(caught, "دریافت اطلاعات فصل‌ها ناموفق بود."));
    } finally {
      setDetailsLoading(false);
    }
  }

  function toggleSeason(seasonNumber: number) {
    setSelectedSeasons((current) =>
      current.includes(seasonNumber)
        ? current.filter((value) => value !== seasonNumber)
        : [...current, seasonNumber].sort((a, b) => a - b),
    );
  }

  async function confirmImport() {
    if (!target) return;
    setImporting(true);
    try {
      const result = await apiTmdbService.importTitle({
        mediaType: target.mediaType,
        tmdbId: target.tmdbId,
        publish,
        ...(target.mediaType === "series" ? { seasons: selectedSeasons } : {}),
      });
      toast.success(result.created ? "عنوان به کتابخانه اضافه شد." : "عنوان موجود به‌روزرسانی شد.", {
        description: `شناسه: ${result.slug}`,
        action: {
          label: "ویرایش",
          onClick: () => router.push(`/admin/titles/${result.titleId}/edit`),
        },
      });
      setTarget(null);
    } catch (caught) {
      toast.error(errorMessage(caught, "وارد کردن عنوان به کتابخانه ناموفق بود."));
    } finally {
      setImporting(false);
    }
  }

  const items = data?.items ?? [];
  const meta = data?.meta;
  const showEmpty = !loading && !error && items.length === 0;
  const seasonOptions = details?.seasons ?? [];

  return (
    <div>
      <AdminPageHeader
        title="کشف TMDB"
        description="فیلم‌ها و سریال‌های محبوب TMDB را مرور کنید و عنوان‌های انتخاب‌شده را به‌صورت امن و بدون رکورد تکراری به کتابخانه پرده اضافه کنید."
        actions={
          <Button
            variant="secondary"
            onClick={() => {
              if (tab === "genres") retryGenres();
              else retry();
            }}
            disabled={loading || genresLoading}
          >
            <RefreshCw className={loading || genresLoading ? "animate-spin" : undefined} />
            به‌روزرسانی
          </Button>
        }
      />

      <div className="mb-5 rounded-xl border border-primary/20 bg-primary/6 px-4 py-3 text-xs leading-6 text-muted">
        <span className="font-semibold text-foreground">راهنما:</span> عنوان‌های واردشده به‌صورت پیش‌فرض در وضعیت «پیش‌نویس» ذخیره می‌شوند. پخش ویدیو پس از آپلود فایل
        ویدیویی از بخش مدیریت رسانه فعال می‌شود؛ این بخش فقط اطلاعات متادیتا و ساختار فصل و قسمت را از TMDB وارد می‌کند.
      </div>

      <Tabs value={tab} onValueChange={(value) => changeTab(value as TabKey)}>
        <TabsList className="mb-5 flex-wrap">
          <TabsTrigger value="movies">محبوب فیلم‌ها</TabsTrigger>
          <TabsTrigger value="tv">محبوب سریال‌ها</TabsTrigger>
          <TabsTrigger value="trending">ترندها</TabsTrigger>
          <TabsTrigger value="search">جستجو</TabsTrigger>
          <TabsTrigger value="genres">ژانرها</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab === "search" && (
        <div className="relative mb-5 max-w-xl">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="نام فیلم یا سریال را جستجو کنید..."
            className="h-11 ps-9"
            aria-label="جستجو در TMDB"
          />
        </div>
      )}

      {tab === "genres" ? (
        <div className="space-y-5">
          {genresLoading && (
            <div className="grid gap-4 lg:grid-cols-2">
              {Array.from({ length: 2 }).map((_, index) => (
                <Skeleton key={index} className="h-48 w-full rounded-2xl" />
              ))}
            </div>
          )}
          {!genresLoading && genresError && (
            <ErrorState
              title="دریافت ژانرها ناموفق بود"
              description={genresError}
              action={
                <Button variant="secondary" onClick={retryGenres}>
                  <RefreshCw />
                  تلاش مجدد
                </Button>
              }
            />
          )}
          {!genresLoading && !genresError && genres && (
            <div className="grid gap-4 lg:grid-cols-2">
              {[
                { title: "ژانرهای فیلم", list: genres.movie },
                { title: "ژانرهای سریال", list: genres.tv },
              ].map((group) => (
                <section key={group.title} className="rounded-2xl border border-border bg-surface p-5">
                  <h2 className="mb-4 flex items-center gap-2 text-sm font-bold">
                    <Globe className="size-4 text-primary" />
                    {group.title}
                    <Badge variant="secondary">{formatNumber(group.list.length)}</Badge>
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {group.list.map((genre) => (
                      <Badge key={genre.id} variant="outline" className="px-2.5 py-1 text-xs font-medium">
                        {genre.name}
                      </Badge>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {loading && <CardSkeletons />}

          {!loading && error && (
            <ErrorState
              title="دریافت اطلاعات از TMDB ناموفق بود"
              description={error}
              action={
                <Button variant="secondary" onClick={retry}>
                  <RefreshCw />
                  تلاش مجدد
                </Button>
              }
            />
          )}

          {showEmpty && tab === "search" && !debouncedQuery && (
            <EmptyState
              icon={Search}
              title="عبارت موردنظر را جستجو کنید"
              description="نام فیلم یا سریال را وارد کنید تا نتایج TMDB نمایش داده شود."
            />
          )}

          {showEmpty && (tab !== "search" || Boolean(debouncedQuery)) && (
            <EmptyState
              icon={Search}
              title="نتیجه‌ای پیدا نشد"
              description="عبارت دیگری را امتحان کنید یا صفحه دیگری را بررسی کنید."
            />
          )}

          {!loading && !error && items.length > 0 && (
            <>
              <div className="flex items-center justify-between text-xs text-muted">
                <span>
                  {formatNumber(meta?.total ?? 0)} نتیجه
                  {meta ? ` · صفحه ${formatNumber(meta.page)} از ${formatNumber(meta.totalPages)}` : ""}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {items.map((item) => (
                  <TmdbCard
                    key={`${item.mediaType}-${item.tmdbId}`}
                    item={item}
                    onImport={() => void openImport(item)}
                  />
                ))}
              </div>
              {meta && meta.totalPages > 1 && (
                <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={changePage} className="pt-2" />
              )}
            </>
          )}
        </div>
      )}

      <Dialog open={Boolean(target)} onOpenChange={(open) => !open && !importing && setTarget(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>افزودن «{target?.title ?? ""}» به کتابخانه</DialogTitle>
            <DialogDescription>
              این عنوان با شناسه یکتای TMDB ذخیره می‌شود؛ وارد کردن دوباره همان عنوان، رکورد قبلی را به‌روزرسانی می‌کند و رکورد تکراری نمی‌سازد.
            </DialogDescription>
          </DialogHeader>

          {target?.mediaType === "series" && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-muted">انتخاب فصل‌ها برای وارد کردن</p>
              {detailsLoading && (
                <div className="space-y-2">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              )}
              {!detailsLoading && seasonOptions.length === 0 && (
                <p className="rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs text-muted">
                  فصلی برای این سریال ثبت نشده است؛ فقط اطلاعات کلی سریال وارد می‌شود.
                </p>
              )}
              {!detailsLoading && seasonOptions.length > 0 && (
                <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-xl border border-border bg-surface-2 p-2">
                  {seasonOptions.map((season) => (
                    <label
                      key={season.seasonNumber}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-surface-3"
                    >
                      <Checkbox
                        checked={selectedSeasons.includes(season.seasonNumber)}
                        onCheckedChange={() => toggleSeason(season.seasonNumber)}
                        aria-label={`انتخاب ${season.title}`}
                      />
                      <span className="flex-1 font-medium">{season.title}</span>
                      <span className="text-[11px] text-muted">
                        {formatNumber(season.episodeCount)} قسمت
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface-2 px-3.5 py-3">
            <div>
              <p className="text-sm font-semibold">انتشار فوری</p>
              <p className="mt-0.5 text-[11px] text-muted">در صورت غیرفعال بودن، عنوان به‌صورت پیش‌نویس ذخیره می‌شود.</p>
            </div>
            <Switch checked={publish} onCheckedChange={setPublish} aria-label="انتشار فوری عنوان" />
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setTarget(null)} disabled={importing}>
              انصراف
            </Button>
            <Button
              onClick={() => void confirmImport()}
              disabled={importing || detailsLoading || (target?.mediaType === "series" && selectedSeasons.length === 0)}
            >
              <Download className={importing ? "animate-bounce" : undefined} />
              {importing ? "در حال وارد کردن..." : "وارد کردن به کتابخانه"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
