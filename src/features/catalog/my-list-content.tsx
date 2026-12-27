"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Film, Search, Tv } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ContentGrid } from "@/components/streaming/content-grid";
import { useAppStore } from "@/stores/app-store";
import { formatNumber } from "@/lib/formatters";
import { cn } from "@/lib/utils";

const filters = [
  { value: "all", label: "همه", icon: Bookmark },
  { value: "movie", label: "فیلم‌ها", icon: Film },
  { value: "series", label: "سریال‌ها", icon: Tv },
] as const;

export function MyListContent() {
  const [filter, setFilter] = useState<"all" | "movie" | "series">("all");
  const titles = useAppStore((state) => state.titles);
  const watchlist = useAppStore((state) => state.watchlist);
  const saved = watchlist.map((id) => titles.find((title) => title.id === id)).filter((title): title is (typeof titles)[number] => Boolean(title));
  const visible = filter === "all" ? saved : saved.filter((title) => title.type === filter);

  return (
    <div className="container-page pb-12 pt-28">
      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <Badge variant="secondary" className="mb-3">کتابخانه شخصی</Badge>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">لیست من</h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-muted">قصه‌هایی که برای بعد ذخیره کرده‌اید؛ {formatNumber(saved.length)} عنوان در لیست شما.</p>
        </div>
        <Button asChild variant="secondary"><Link href="/browse"><Search /> پیدا کردن عنوان تازه</Link></Button>
      </div>

      <div className="mb-7 flex flex-wrap gap-2" role="tablist" aria-label="فیلتر نوع محتوا">
        {filters.map(({ value, label, icon: Icon }) => {
          const count = value === "all" ? saved.length : saved.filter((title) => title.type === value).length;
          return (
            <button
              key={value}
              role="tab"
              aria-selected={filter === value}
              onClick={() => setFilter(value)}
              className={cn("inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors", filter === value ? "border-primary/50 bg-primary/12 text-primary" : "border-border bg-surface-2 text-muted hover:text-foreground")}
            >
              <Icon className="size-4" /> {label}
              <span className="rounded-md bg-black/15 px-1.5 py-0.5 text-[10px]">{formatNumber(count)}</span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title={saved.length === 0 ? "لیست شما هنوز خالی است" : "در این دسته عنوانی ذخیره نکرده‌اید"}
          description={saved.length === 0 ? "از صفحه هر فیلم یا سریال، آن را به لیست خود اضافه کنید تا بعداً راحت پیدایش کنید." : "فیلتر دیگری را امتحان کنید یا عنوان تازه‌ای به لیست اضافه کنید."}
          action={<Button asChild><Link href="/browse">کاوش در کاتالوگ</Link></Button>}
        />
      ) : (
        <ContentGrid items={visible} />
      )}
    </div>
  );
}
