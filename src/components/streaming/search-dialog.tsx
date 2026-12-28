"use client";

import { useDeferredValue, useEffect, useState } from "react";
import { ContentImage as Image } from "@/components/shared/content-image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock3, Search, Trash2, TrendingUp, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { mapTmdbPreview } from "@/features/catalog/tmdb-mapper";
import { useAppStore } from "@/stores/app-store";
import { isApiEnabled } from "@/lib/api/config";
import { CONTENT_TYPE_LABELS } from "@/lib/constants";
import { formatNumber } from "@/lib/formatters";
import { apiTmdbService } from "@/services/api/tmdb-service";
import type { Title } from "@/types";

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim().toLocaleLowerCase("fa-IR"));
  const titles = useAppStore((state) => state.titles);
  const history = useAppStore((state) => state.searchHistory);
  const addSearch = useAppStore((state) => state.addSearch);
  const clearHistory = useAppStore((state) => state.clearSearchHistory);
  const apiEnabled = isApiEnabled();
  const [liveData, setLiveData] = useState<{ query: string; items: Title[] } | null>(null);
  const [liveTrending, setLiveTrending] = useState<Title[]>([]);

  useEffect(() => {
    if (!apiEnabled || !open) return;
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
  }, [apiEnabled, open]);

  useEffect(() => {
    if (!apiEnabled || !deferredQuery) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const result = await apiTmdbService.search({ q: deferredQuery, type: "multi", page: 1 });
          if (!cancelled) {
            setLiveData({ query: deferredQuery, items: result.items.slice(0, 6).map(mapTmdbPreview) });
          }
        } catch {
          // Keep local results when TMDB is unreachable.
        }
      })();
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [apiEnabled, deferredQuery]);

  const localResults = deferredQuery
    ? titles
        .filter((item) =>
          [item.title, item.originalTitle, item.director, ...item.cast]
            .join(" ")
            .toLocaleLowerCase("fa-IR")
            .includes(deferredQuery),
        )
        .slice(0, 6)
    : [];
  const liveResults = liveData?.query === deferredQuery ? liveData.items : null;
  const results = liveResults ?? localResults;
  const suggestions = liveTrending.length > 0
    ? liveTrending.slice(0, 4)
    : titles.filter((item) => item.trendingScore >= 90).slice(0, 4);

  function submit(value = query) {
    const clean = value.trim();
    if (!clean) return;
    addSearch(clean);
    onOpenChange(false);
    router.push(`/search?q=${encodeURIComponent(clean)}`);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl gap-0 overflow-hidden p-0 sm:p-0">
        <DialogHeader className="border-b border-border p-5 pe-14">
          <DialogTitle>جست‌وجو در پرده</DialogTitle>
          <DialogDescription>نام فیلم، سریال، بازیگر یا کارگردان را بنویسید.</DialogDescription>
        </DialogHeader>
        <div className="p-4">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
            className="relative"
          >
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="مثلاً: تهران نیمه‌شب، علمی‌تخیلی، آرش صفایی..."
              className="h-12 ps-10 pe-24 text-base"
              aria-label="عبارت جست‌وجو"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} className="absolute end-20 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-foreground" aria-label="پاک کردن جست‌وجو">
                <X className="size-4" />
              </button>
            )}
            <Button type="submit" size="sm" className="absolute end-1.5 top-1/2 -translate-y-1/2">جست‌وجو</Button>
          </form>
        </div>

        <div className="max-h-[48vh] overflow-y-auto px-4 pb-5">
          {!query && history.length > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="flex items-center gap-2 text-xs font-semibold text-muted"><Clock3 className="size-3.5" /> جست‌وجوهای اخیر</p>
                <button onClick={clearHistory} className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-danger"><Trash2 className="size-3" /> پاک کردن</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {history.map((item) => (
                  <button key={item} onClick={() => submit(item)} className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs text-muted transition-colors hover:border-border-strong hover:text-foreground">
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!query && (
            <div className="mt-5">
              <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-muted"><TrendingUp className="size-3.5" /> پیشنهادهای داغ</p>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {suggestions.map((item) => (
                  <button key={item.id} onClick={() => submit(item.title)} className="flex items-center gap-3 rounded-xl p-2 text-start transition-colors hover:bg-surface-2">
                    <span className="relative h-14 w-10 shrink-0 overflow-hidden rounded-md"><Image src={item.poster} alt="" fill className="object-cover" /></span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{item.title}</span>
                      <span className="mt-1 block text-[11px] text-muted">{CONTENT_TYPE_LABELS[item.type]} · {formatNumber(item.releaseYear)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {query && results.length > 0 && (
            <div className="grid gap-1.5">
              <p className="mb-1 text-xs font-semibold text-muted">{formatNumber(results.length)} نتیجه سریع</p>
              {results.map((item) => (
                <Link key={item.id} href={`/title/${item.slug}`} onClick={() => onOpenChange(false)} className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-surface-2">
                  <span className="relative h-16 w-11 shrink-0 overflow-hidden rounded-md"><Image src={item.poster} alt="" fill className="object-cover" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold">{item.title}</span>
                      <Badge variant="secondary" className="text-[10px]">{CONTENT_TYPE_LABELS[item.type]}</Badge>
                    </span>
                    <span className="mt-1 block truncate text-xs text-muted">{item.originalTitle} · {formatNumber(item.releaseYear)}</span>
                  </span>
                  <span className="text-xs font-bold text-primary">{formatNumber(item.rating)}</span>
                </Link>
              ))}
            </div>
          )}

          {query && results.length === 0 && (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold">نتیجه‌ای پیدا نشد</p>
              <p className="mt-1 text-xs text-muted">عبارت دیگری را امتحان کنید یا صفحه جست‌وجو را ببینید.</p>
              <Button variant="secondary" size="sm" className="mt-4" onClick={() => submit()}>جست‌وجوی کامل</Button>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-border bg-surface-2/50 px-5 py-3 text-[11px] text-muted">
          <span>{apiEnabled && liveResults !== null ? "جست‌وجوی زنده روی TMDB" : "جست‌وجوی زنده روی کاتالوگ پرده"}</span>
          <kbd className="rounded border border-border-strong px-1.5 py-0.5 font-sans text-[10px]">Enter</kbd>
        </div>
      </DialogContent>
    </Dialog>
  );
}
