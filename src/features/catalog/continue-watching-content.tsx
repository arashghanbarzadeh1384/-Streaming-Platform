"use client";

import Link from "next/link";
import { Clock3, Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ContinueWatchingCard } from "@/components/streaming/continue-watching-card";
import { useAppStore } from "@/stores/app-store";
import { formatNumber } from "@/lib/formatters";

export function ContinueWatchingContent() {
  const titles = useAppStore((state) => state.titles);
  const progress = useAppStore((state) => state.progress);
  const clearProgress = useAppStore((state) => state.clearProgress);
  const items = [...progress]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((entry) => ({ title: titles.find((title) => title.id === entry.titleId), progress: entry }))
    .filter((entry): entry is { title: (typeof titles)[number]; progress: (typeof progress)[number] } => Boolean(entry.title));

  return (
    <div className="container-page pb-12 pt-28">
      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <Badge variant="secondary" className="mb-3">تماشای نیمه‌کاره</Badge>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">ادامه تماشا</h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-muted">از همان ثانیه‌ای که رها کردید برگردید. {formatNumber(items.length)} عنوان در انتظار شماست.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="secondary"><Link href="/browse"><Search /> کاوش عنوان تازه</Link></Button>
          {items.length > 0 && (
            <ConfirmDialog
              trigger={<Button variant="ghost" className="text-danger"><Trash2 /> پاک کردن همه</Button>}
              title="پاک کردن تاریخچه ادامه تماشا؟"
              description="همه پیشرفت‌های ذخیره‌شده حذف می‌شوند. این کار قابل بازگشت نیست."
              onConfirm={clearProgress}
            />
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={Clock3} title="چیزی برای ادامه دادن نیست" description="وقتی تماشای فیلم یا سریالی را شروع کنید، پیشرفت شما همین‌جا ذخیره می‌شود." action={<Button asChild><Link href="/browse">شروع تماشا</Link></Button>} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {items.map(({ title, progress: entry }) => <ContinueWatchingCard key={title.id} item={title} progress={entry} />)}
        </div>
      )}
    </div>
  );
}
