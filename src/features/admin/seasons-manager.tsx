"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clapperboard, Edit3, ListVideo, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { FormField } from "@/components/admin/form-field";
import { useStoreHydrated } from "@/hooks/use-store-hydrated";
import { formatNumber } from "@/lib/formatters";
import { useAppStore } from "@/stores/app-store";
import type { Season } from "@/types";

export function SeasonsManager({ seriesId }: { seriesId: string }) {
  const hydrated = useStoreHydrated();
  const series = useAppStore((state) => state.titles.find((title) => title.id === seriesId && title.type === "series"));
  const addSeason = useAppStore((state) => state.addSeason);
  const updateSeason = useAppStore((state) => state.updateSeason);
  const deleteSeason = useAppStore((state) => state.deleteSeason);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Season | undefined>();
  const [number, setNumber] = useState(1);
  const [title, setTitle] = useState("");
  const [year, setYear] = useState(2026);
  const [error, setError] = useState("");
  const seasons = useMemo(
    () => [...(series?.seasons ?? [])].sort((a, b) => a.number - b.number),
    [series?.seasons],
  );

  if (!hydrated) return <div className="space-y-5"><Skeleton className="h-16 w-80" /><Skeleton className="h-48 w-full" /></div>;
  if (!series) return <EmptyState icon={Clapperboard} title="سریال پیدا نشد" description="شناسه سریال معتبر نیست یا حذف شده است." action={<Button asChild><Link href="/admin/series">بازگشت به سریال‌ها</Link></Button>} />;

  function openCreate() {
    setEditing(undefined);
    const nextNumber = seasons.reduce((max, season) => Math.max(max, season.number), 0) + 1;
    setNumber(nextNumber);
    setTitle(`فصل ${nextNumber}`);
    setYear(new Date().getFullYear());
    setError("");
    setOpen(true);
  }

  function openEdit(season: Season) {
    setEditing(season);
    setNumber(season.number);
    setTitle(season.title);
    setYear(season.year);
    setError("");
    setOpen(true);
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (number < 1) return setError("شماره فصل باید حداقل ۱ باشد.");
    if (title.trim().length < 2) return setError("عنوان فصل باید حداقل ۲ کاراکتر باشد.");
    if (year < 1900 || year > 2100) return setError("سال فصل معتبر نیست.");
    if (seasons.some((season) => season.number === number && season.id !== editing?.id)) return setError("فصلی با این شماره از قبل وجود دارد.");
    if (editing) {
      updateSeason(seriesId, { ...editing, number, title: title.trim(), year });
      toast.success("فصل ویرایش شد.");
    } else {
      addSeason(seriesId, { number, title: title.trim(), year });
      toast.success("فصل جدید ساخته شد.");
    }
    setOpen(false);
  }

  return (
    <div>
      <AdminPageHeader
        title={`فصل‌های «${series.title}»`}
        description="فصل‌های سریال را ایجاد، ویرایش یا حذف کنید. سپس قسمت‌های هر فصل را مدیریت کنید."
        actions={<><Button variant="secondary" asChild><Link href="/admin/series"><ArrowRight /> بازگشت</Link></Button><Button variant="secondary" asChild><Link href={`/admin/series/${seriesId}/episodes`}><ListVideo /> همه قسمت‌ها</Link></Button><Button onClick={openCreate}><Plus /> افزودن فصل</Button></>}
      />

      {seasons.length === 0 ? (
        <EmptyState icon={Clapperboard} title="هنوز فصلی ساخته نشده" description="اولین فصل سریال را بسازید تا بتوانید قسمت‌ها را به آن اضافه کنید." action={<Button onClick={openCreate}><Plus /> ساخت اولین فصل</Button>} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {seasons.map((season) => (
            <article key={season.id} className="rounded-2xl border border-border bg-surface/55 p-5 transition-colors hover:border-border-strong">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-2xl font-black text-primary">{formatNumber(season.number)}</span>
                  <div><h2 className="text-lg font-bold">{season.title}</h2><p className="mt-1 text-xs text-muted">سال {formatNumber(season.year)} · {formatNumber(season.episodes.length)} قسمت</p></div>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon-sm" onClick={() => openEdit(season)} aria-label="ویرایش فصل"><Edit3 /></Button>
                  <ConfirmDialog trigger={<Button variant="ghost" size="icon-sm" className="text-muted hover:text-danger" aria-label="حذف فصل"><Trash2 /></Button>} title={`حذف «${season.title}»؟`} description={`${formatNumber(season.episodes.length)} قسمت این فصل نیز حذف می‌شوند.`} onConfirm={() => { deleteSeason(seriesId, season.id); toast.success("فصل حذف شد."); }} />
                </div>
              </div>
              <div className="mt-4 rounded-xl bg-surface-2/60 p-3">
                {season.episodes.length === 0 ? <p className="text-xs text-muted">هنوز قسمتی در این فصل ثبت نشده است.</p> : <div className="flex flex-wrap gap-1.5">{season.episodes.slice(0, 5).map((episode) => <Badge key={episode.id} variant="secondary">قسمت {formatNumber(episode.number)}: {episode.title}</Badge>)}{season.episodes.length > 5 && <Badge variant="secondary">+{formatNumber(season.episodes.length - 5)}</Badge>}</div>}
              </div>
              <Button asChild className="mt-4 w-full" variant="secondary"><Link href={`/admin/series/${seriesId}/episodes?season=${season.id}`}><ListVideo /> مدیریت قسمت‌های این فصل</Link></Button>
            </article>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editing ? "ویرایش فصل" : "ساخت فصل جدید"}</DialogTitle><DialogDescription>شماره و مشخصات فصل را وارد کنید.</DialogDescription></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <FormField label="شماره فصل" htmlFor="season-number" required><Input id="season-number" type="number" min={1} dir="ltr" value={number} onChange={(event) => setNumber(Number(event.target.value))} /></FormField>
            <FormField label="عنوان فصل" htmlFor="season-title" required><Input id="season-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="فصل اول" /></FormField>
            <FormField label="سال انتشار" htmlFor="season-year" required><Input id="season-year" type="number" dir="ltr" value={year} onChange={(event) => setYear(Number(event.target.value))} /></FormField>
            {error && <p role="alert" className="rounded-lg border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>}
            <DialogFooter><Button type="button" variant="secondary" onClick={() => setOpen(false)}>انصراف</Button><Button type="submit"><Save /> ذخیره فصل</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
