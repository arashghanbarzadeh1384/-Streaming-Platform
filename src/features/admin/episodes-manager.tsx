"use client";

import { useState } from "react";
import { ContentImage as Image } from "@/components/shared/content-image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUp, Clapperboard, Edit3, ExternalLink, ListVideo, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { FormField } from "@/components/admin/form-field";
import { ImageUpload } from "@/components/admin/image-upload";
import { SeasonSelector } from "@/components/streaming/season-selector";
import { useStoreHydrated } from "@/hooks/use-store-hydrated";
import { DEMO_VIDEO_URL } from "@/lib/constants";
import { formatDate, formatDuration, formatNumber } from "@/lib/formatters";
import { createId } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";
import type { Episode } from "@/types";

interface EpisodeForm {
  number: number;
  title: string;
  description: string;
  duration: number;
  releaseDate: string;
  thumbnail: string;
  sourceUrl: string;
}

const emptyForm: EpisodeForm = {
  number: 1,
  title: "",
  description: "",
  duration: 45,
  releaseDate: "2026-12-27",
  thumbnail: "/images/backdrops/backdrop-01.svg",
  sourceUrl: DEMO_VIDEO_URL,
};

export function EpisodesManager({ seriesId, initialSeasonId }: { seriesId: string; initialSeasonId?: string }) {
  const hydrated = useStoreHydrated();
  const series = useAppStore((state) => state.titles.find((title) => title.id === seriesId && title.type === "series"));
  const upsertEpisode = useAppStore((state) => state.upsertEpisode);
  const deleteEpisode = useAppStore((state) => state.deleteEpisode);
  const reorderEpisode = useAppStore((state) => state.reorderEpisode);
  const seasons = [...(series?.seasons ?? [])].sort((a, b) => a.number - b.number);
  const [seasonId, setSeasonId] = useState(initialSeasonId ?? seasons[0]?.id ?? "");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Episode | undefined>();
  const [form, setForm] = useState<EpisodeForm>(emptyForm);
  const [error, setError] = useState("");
  const activeSeason = seasons.find((season) => season.id === seasonId) ?? seasons[0];
  const episodes = [...(activeSeason?.episodes ?? [])].sort((a, b) => a.number - b.number);

  if (!hydrated) return <div className="space-y-5"><Skeleton className="h-16 w-80" /><Skeleton className="h-64 w-full" /></div>;
  if (!series) return <EmptyState icon={Clapperboard} title="سریال پیدا نشد" description="شناسه سریال معتبر نیست یا حذف شده است." action={<Button asChild><Link href="/admin/series">بازگشت به سریال‌ها</Link></Button>} />;
  if (!activeSeason) return <EmptyState icon={Clapperboard} title="ابتدا یک فصل بسازید" description="برای افزودن قسمت، سریال باید حداقل یک فصل داشته باشد." action={<Button asChild><Link href={`/admin/series/${seriesId}/seasons`}>مدیریت فصل‌ها</Link></Button>} />;

  function openCreate() {
    setEditing(undefined);
    setForm({ ...emptyForm, number: episodes.reduce((max, episode) => Math.max(max, episode.number), 0) + 1, releaseDate: `${activeSeason?.year ?? 2026}-01-01` });
    setError("");
    setOpen(true);
  }

  function openEdit(episode: Episode) {
    setEditing(episode);
    setForm({ number: episode.number, title: episode.title, description: episode.description, duration: episode.duration, releaseDate: episode.releaseDate, thumbnail: episode.thumbnail, sourceUrl: episode.sourceUrl });
    setError("");
    setOpen(true);
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (form.number < 1) return setError("شماره قسمت باید حداقل ۱ باشد.");
    if (form.title.trim().length < 2) return setError("عنوان قسمت باید حداقل ۲ کاراکتر باشد.");
    if (form.description.trim().length < 10) return setError("توضیح قسمت باید حداقل ۱۰ کاراکتر باشد.");
    if (form.duration < 1) return setError("مدت زمان معتبر نیست.");
    if (!form.releaseDate) return setError("تاریخ انتشار را وارد کنید.");
    if (!form.thumbnail) return setError("تصویر قسمت را انتخاب کنید.");
    try {
      new URL(form.sourceUrl);
    } catch {
      return setError("نشانی منبع پخش معتبر نیست.");
    }
    if (episodes.some((episode) => episode.number === form.number && episode.id !== editing?.id)) return setError("قسمتی با این شماره در این فصل وجود دارد.");
    const episode: Episode = {
      id: editing?.id ?? createId(`ep-${activeSeason.number}`),
      number: form.number,
      title: form.title.trim(),
      description: form.description.trim(),
      duration: form.duration,
      releaseDate: form.releaseDate,
      thumbnail: form.thumbnail,
      sourceUrl: form.sourceUrl,
    };
    upsertEpisode(seriesId, activeSeason.id, episode);
    toast.success(editing ? "قسمت ویرایش شد." : "قسمت جدید اضافه شد.");
    setOpen(false);
  }

  return (
    <div>
      <AdminPageHeader
        title={`قسمت‌های «${series.title}»`}
        description="قسمت‌ها را ایجاد، ویرایش، حذف و مرتب کنید. تغییر ترتیب شماره قسمت‌ها را به‌روزرسانی می‌کند."
        actions={<><Button variant="secondary" asChild><Link href="/admin/series"><ArrowRight /> بازگشت</Link></Button><Button variant="secondary" asChild><Link href={`/admin/series/${seriesId}/seasons`}><Clapperboard /> مدیریت فصل‌ها</Link></Button><Button onClick={openCreate}><Plus /> افزودن قسمت</Button></>}
      />

      <div className="mb-6 rounded-2xl border border-border bg-surface/50 p-4">
        <p className="mb-3 text-xs font-semibold text-muted">انتخاب فصل</p>
        <SeasonSelector seasons={seasons} value={activeSeason.id} onChange={setSeasonId} />
      </div>

      {episodes.length === 0 ? (
        <EmptyState icon={ListVideo} title="این فصل هنوز قسمتی ندارد" description="اولین قسمت این فصل را اضافه کنید." action={<Button onClick={openCreate}><Plus /> افزودن اولین قسمت</Button>} />
      ) : (
        <div className="grid gap-3">
          {episodes.map((episode, index) => (
            <article key={episode.id} className="grid gap-4 rounded-2xl border border-border bg-surface/55 p-4 transition-colors hover:border-border-strong sm:grid-cols-[190px_1fr_auto] sm:items-center">
              <div className="relative aspect-video overflow-hidden rounded-xl bg-surface-2"><Image src={episode.thumbnail} alt="" fill sizes="190px" className="object-cover" /><Badge variant="dark" className="absolute start-2 top-2">قسمت {formatNumber(episode.number)}</Badge></div>
              <div className="min-w-0">
                <h2 className="text-base font-bold">{episode.title}</h2>
                <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-muted">{episode.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted"><Badge variant="secondary">{formatDuration(episode.duration)}</Badge><span>{formatDate(episode.releaseDate, "d MMM yyyy")}</span><span className="max-w-64 truncate" dir="ltr">{episode.sourceUrl}</span></div>
              </div>
              <div className="flex items-center gap-1 sm:flex-col">
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon-sm" disabled={index === 0} onClick={() => reorderEpisode(seriesId, activeSeason.id, episode.id, -1)} aria-label="انتقال به بالا"><ArrowUp /></Button>
                  <Button variant="ghost" size="icon-sm" disabled={index === episodes.length - 1} onClick={() => reorderEpisode(seriesId, activeSeason.id, episode.id, 1)} aria-label="انتقال به پایین"><ArrowDown /></Button>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon-sm" asChild><Link href={`/watch/${seriesId}?episode=${episode.id}`} target="_blank" aria-label="پیش‌نمایش پخش"><ExternalLink /></Link></Button>
                  <Button variant="ghost" size="icon-sm" onClick={() => openEdit(episode)} aria-label="ویرایش قسمت"><Edit3 /></Button>
                  <ConfirmDialog trigger={<Button variant="ghost" size="icon-sm" className="text-muted hover:text-danger" aria-label="حذف قسمت"><Trash2 /></Button>} title={`حذف قسمت «${episode.title}»؟`} description="این قسمت از فصل و صفحه عمومی سریال حذف می‌شود." onConfirm={() => { deleteEpisode(seriesId, activeSeason.id, episode.id); toast.success("قسمت حذف شد."); }} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{editing ? "ویرایش قسمت" : "افزودن قسمت جدید"}</DialogTitle><DialogDescription>فصل {formatNumber(activeSeason.number)} · اطلاعات قسمت و منبع پخش نمایشی را وارد کنید.</DialogDescription></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="شماره قسمت" htmlFor="episode-number" required><Input id="episode-number" type="number" min={1} dir="ltr" value={form.number} onChange={(event) => setForm({ ...form, number: Number(event.target.value) })} /></FormField>
              <FormField label="مدت زمان (دقیقه)" htmlFor="episode-duration" required><Input id="episode-duration" type="number" min={1} dir="ltr" value={form.duration} onChange={(event) => setForm({ ...form, duration: Number(event.target.value) })} /></FormField>
              <FormField label="عنوان قسمت" htmlFor="episode-title" required className="sm:col-span-2"><Input id="episode-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="نام قسمت" /></FormField>
              <FormField label="توضیح قسمت" htmlFor="episode-description" required className="sm:col-span-2"><Textarea id="episode-description" rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="خلاصه اتفاق‌های این قسمت..." /></FormField>
              <FormField label="تاریخ انتشار" htmlFor="episode-date" required><Input id="episode-date" type="date" dir="ltr" value={form.releaseDate} onChange={(event) => setForm({ ...form, releaseDate: event.target.value })} /></FormField>
              <FormField label="نشانی منبع پخش (دمو)" htmlFor="episode-source" required><Input id="episode-source" dir="ltr" value={form.sourceUrl} onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })} /></FormField>
            </div>
            <ImageUpload label="تصویر بندانگشتی قسمت (۱۶:۹)" value={form.thumbnail} onChange={(value) => setForm({ ...form, thumbnail: value })} aspect="backdrop" />
            {error && <p role="alert" className="rounded-lg border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>}
            <DialogFooter><Button type="button" variant="secondary" onClick={() => setOpen(false)}>انصراف</Button><Button type="submit"><Save /> ذخیره قسمت</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
