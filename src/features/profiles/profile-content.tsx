"use client";

import { useState } from "react";
import { ContentImage as Image } from "@/components/shared/content-image";
import Link from "next/link";
import { Clock3, Edit3, Play, Plus, Settings2, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { SectionHeading } from "@/components/shared/section-heading";
import { WatchProgress } from "@/components/streaming/watch-progress";
import { ProfileAvatar } from "@/components/streaming/profile-avatar";
import { ProfileFormDialog } from "@/features/profiles/profile-form-dialog";
import { useAppStore } from "@/stores/app-store";
import { formatClock, formatNumber, formatRelative } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/types";

export function ProfileContent() {
  const profiles = useAppStore((state) => state.profiles);
  const currentProfileId = useAppStore((state) => state.currentProfileId);
  const setProfile = useAppStore((state) => state.setProfile);
  const deleteProfile = useAppStore((state) => state.deleteProfile);
  const titles = useAppStore((state) => state.titles);
  const progress = useAppStore((state) => state.progress);
  const removeProgress = useAppStore((state) => state.removeProgress);
  const auth = useAppStore((state) => state.auth);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<UserProfile | undefined>();
  const history = [...progress]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((entry) => ({ entry, title: titles.find((title) => title.id === entry.titleId) }))
    .filter((item): item is { entry: (typeof progress)[number]; title: (typeof titles)[number] } => Boolean(item.title))
    .slice(0, 6);

  function openCreate() {
    setEditing(undefined);
    setDialogOpen(true);
  }

  function openEdit(profile: UserProfile) {
    setEditing(profile);
    setDialogOpen(true);
  }

  function activate(profile: UserProfile) {
    setProfile(profile.id);
    toast.success(`پروفایل «${profile.name}» فعال شد.`);
  }

  return (
    <div className="container-page pb-12 pt-28">
      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <Badge variant="secondary" className="mb-3">حساب کاربری</Badge>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">پروفایل‌ها و تنظیمات</h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-muted">پروفایل‌ها، سلیقه تماشا و تاریخچه فعالیت حساب <span className="font-medium text-foreground">{auth.name || "شما"}</span> را مدیریت کنید.</p>
        </div>
        <Button onClick={openCreate}><Plus /> پروفایل جدید</Button>
      </div>

      <section className="mb-12">
        <SectionHeading title="پروفایل‌های من" subtitle="پروفایل فعال با حاشیه طلایی مشخص شده است." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {profiles.map((profile) => {
            const active = profile.id === currentProfileId;
            return (
              <article key={profile.id} className={cn("group rounded-2xl border bg-surface/55 p-5 transition-all", active ? "border-primary/55 shadow-[0_0_0_1px_color-mix(in_srgb,var(--primary)_25%,transparent)]" : "border-border hover:border-border-strong")}>
                <div className="flex items-start justify-between gap-3">
                  <ProfileAvatar profile={profile} size="lg" />
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon-sm" onClick={() => openEdit(profile)} aria-label={`ویرایش ${profile.name}`}><Edit3 /></Button>
                    {profiles.length > 1 && (
                      <ConfirmDialog
                        trigger={<Button variant="ghost" size="icon-sm" className="text-muted hover:text-danger" aria-label={`حذف ${profile.name}`}><Trash2 /></Button>}
                        title={`حذف پروفایل «${profile.name}»؟`}
                        description="تنظیمات این پروفایل حذف می‌شود. تاریخچه کلی حساب باقی می‌ماند."
                        onConfirm={() => { deleteProfile(profile.id); toast.success("پروفایل حذف شد."); }}
                      />
                    )}
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <h3 className="text-lg font-bold">{profile.name}</h3>
                  {profile.kids && <Badge variant="warning">کودکان</Badge>}
                  {active && <Badge>فعال</Badge>}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-muted">
                  <span className="rounded-md bg-surface-2 px-2 py-1">{profile.language === "fa" ? "فارسی" : "English"}</span>
                  <span className="rounded-md bg-surface-2 px-2 py-1">{profile.quality === "auto" ? "کیفیت خودکار" : profile.quality}</span>
                  <span className="rounded-md bg-surface-2 px-2 py-1">{profile.autoplay ? "پخش خودکار" : "پخش دستی"}</span>
                </div>
                <Button variant={active ? "secondary" : "default"} size="sm" className="mt-5 w-full" onClick={() => activate(profile)} disabled={active}>
                  {active ? <><Settings2 /> پروفایل فعال</> : <><UserRound /> فعال کردن پروفایل</>}
                </Button>
              </article>
            );
          })}
          <button onClick={openCreate} className="flex min-h-60 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-strong bg-surface/30 text-muted transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary">
            <span className="flex size-12 items-center justify-center rounded-full border border-current"><Plus className="size-5" /></span>
            <span className="text-sm font-semibold">افزودن پروفایل</span>
          </button>
        </div>
      </section>

      <section>
        <SectionHeading title="تاریخچه تماشا" subtitle="آخرین عنوان‌هایی که در این حساب تماشا کرده‌اید." action={<Button asChild variant="ghost" size="sm"><Link href="/continue-watching">مشاهده همه <Clock3 /></Link></Button>} />
        {history.length === 0 ? (
          <EmptyState icon={Clock3} title="تاریخچه‌ای وجود ندارد" description="پس از شروع تماشای هر فیلم یا سریال، فعالیت شما اینجا نمایش داده می‌شود." action={<Button asChild><Link href="/browse">شروع تماشا</Link></Button>} />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-surface/50">
            {history.map(({ entry, title }) => {
              const episode = title.seasons?.flatMap((season) => season.episodes).find((item) => item.id === entry.episodeId);
              const percent = Math.round((entry.progressSeconds / Math.max(1, entry.durationSeconds)) * 100);
              return (
                <article key={title.id} className="flex flex-col gap-4 border-b border-border p-4 last:border-0 sm:flex-row sm:items-center">
                  <Link href={`/watch/${title.id}${entry.episodeId ? `?episode=${entry.episodeId}` : ""}`} className="relative h-20 w-32 shrink-0 overflow-hidden rounded-xl bg-surface-2">
                    <Image src={episode?.thumbnail ?? title.backdrop} alt="" fill sizes="128px" className="object-cover" />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25"><Play className="size-5 fill-white text-white" /></span>
                    <WatchProgress value={percent} className="absolute inset-x-0 bottom-0 h-1 rounded-none" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-bold">{title.title}</h3>
                    <p className="mt-1 text-xs text-muted">{episode ? `${episode.title} · ` : ""}{formatClock(entry.progressSeconds)} از {formatClock(entry.durationSeconds)}</p>
                    <p className="mt-1 text-[11px] text-muted-2">{formatRelative(entry.updatedAt)} · {formatNumber(percent)}٪ تماشا شده</p>
                  </div>
                  <div className="flex gap-2">
                    <Button asChild size="sm"><Link href={`/watch/${title.id}${entry.episodeId ? `?episode=${entry.episodeId}` : ""}`}><Play className="fill-current" /> ادامه</Link></Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => { removeProgress(title.id); toast.success("از تاریخچه حذف شد."); }} aria-label="حذف از تاریخچه"><Trash2 /></Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ProfileFormDialog open={dialogOpen} onOpenChange={setDialogOpen} profile={editing} />
    </div>
  );
}
