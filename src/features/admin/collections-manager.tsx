"use client";

import { useMemo, useState } from "react";
import { ContentImage as Image } from "@/components/shared/content-image";
import { CalendarDays, Edit3, Eye, EyeOff, Layers, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { FormField } from "@/components/admin/form-field";
import { ImageUpload } from "@/components/admin/image-upload";
import { MultiSelectChips } from "@/components/admin/multi-select-chips";
import { formatDate, formatNumber } from "@/lib/formatters";
import { createId, sleep } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";
import type { Collection } from "@/types";

interface CollectionForm {
  title: string;
  slug: string;
  description: string;
  image: string;
  titleIds: string[];
  order: number;
  visible: boolean;
  featured: boolean;
  startsAt: string;
  endsAt: string;
}

const emptyForm: CollectionForm = { title: "", slug: "", description: "", image: "/images/backdrops/backdrop-01.svg", titleIds: [], order: 1, visible: true, featured: false, startsAt: "2026-12-27", endsAt: "2027-01-31" };
function slugify(value: string) { return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""); }

export function CollectionsManager() {
  const collections = useAppStore((state) => state.collections);
  const titles = useAppStore((state) => state.titles);
  const upsertCollection = useAppStore((state) => state.upsertCollection);
  const deleteCollection = useAppStore((state) => state.deleteCollection);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Collection | undefined>();
  const [form, setForm] = useState<CollectionForm>(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const sorted = useMemo(
    () => [...collections].sort((a, b) => a.order - b.order),
    [collections],
  );

  function openCreate() {
    setEditing(undefined);
    setForm({ ...emptyForm, order: sorted.reduce((max, item) => Math.max(max, item.order), 0) + 1 });
    setError("");
    setOpen(true);
  }

  function openEdit(item: Collection) {
    setEditing(item);
    setForm({ title: item.title, slug: item.slug, description: item.description, image: item.image, titleIds: item.titleIds, order: item.order, visible: item.visible, featured: item.featured, startsAt: item.startsAt, endsAt: item.endsAt });
    setError("");
    setOpen(true);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (form.title.trim().length < 3) return setError("عنوان مجموعه باید حداقل ۳ کاراکتر باشد.");
    if (!/^[a-z0-9-]+$/.test(form.slug)) return setError("نامک فقط شامل حروف کوچک انگلیسی، عدد و خط تیره است.");
    if (form.description.trim().length < 10) return setError("توضیح مجموعه باید حداقل ۱۰ کاراکتر باشد.");
    if (form.titleIds.length === 0) return setError("حداقل یک عنوان برای مجموعه انتخاب کنید.");
    if (form.order < 1) return setError("ترتیب نمایش باید حداقل ۱ باشد.");
    if (!form.startsAt || !form.endsAt || form.endsAt < form.startsAt) return setError("بازه زمانی مجموعه معتبر نیست.");
    if (collections.some((item) => item.slug === form.slug && item.id !== editing?.id)) return setError("این نامک قبلاً استفاده شده است.");
    setSaving(true);
    await sleep(400);
    upsertCollection({ id: editing?.id ?? createId("col"), title: form.title.trim(), slug: form.slug, description: form.description.trim(), image: form.image, titleIds: form.titleIds, order: form.order, visible: form.visible, featured: form.featured, startsAt: form.startsAt, endsAt: form.endsAt });
    setSaving(false);
    setOpen(false);
    toast.success(editing ? "مجموعه ویرایش شد." : "مجموعه جدید ساخته شد.");
  }

  return (
    <div>
      <AdminPageHeader title="مدیریت مجموعه‌ها" description="مجموعه‌های دست‌چین‌شده مثل «داغ‌ترین‌ها» و «انتخاب سردبیر» را بسازید و زمان‌بندی کنید." actions={<Button onClick={openCreate}><Plus /> مجموعه جدید</Button>} />
      {sorted.length === 0 ? <EmptyState icon={Layers} title="مجموعه‌ای وجود ندارد" description="اولین مجموعه دست‌چین‌شده را بسازید." /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {sorted.map((collection) => (
            <article key={collection.id} className="group overflow-hidden rounded-2xl border border-border bg-surface/55 transition-all hover:border-border-strong">
              <div className="relative h-44 overflow-hidden bg-surface-2">
                <Image src={collection.image} alt="" fill sizes="600px" className="object-cover opacity-65 transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-transparent" />
                <div className="absolute start-3 top-3 flex gap-1.5"><Badge variant={collection.visible ? "success" : "secondary"}>{collection.visible ? <><Eye className="size-3" /> قابل نمایش</> : <><EyeOff className="size-3" /> پنهان</>}</Badge>{collection.featured && <Badge>ویژه</Badge>}</div>
                <div className="absolute inset-x-0 bottom-0 p-4 text-white"><h2 className="text-xl font-black">{collection.title}</h2><p className="mt-1 line-clamp-2 text-sm leading-6 text-white/65">{collection.description}</p></div>
              </div>
              <div className="p-4">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted"><Badge variant="secondary">{formatNumber(collection.titleIds.length)} عنوان</Badge><Badge variant="secondary">ترتیب {formatNumber(collection.order)}</Badge><span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" /> {formatDate(collection.startsAt, "d MMM")} تا {formatDate(collection.endsAt, "d MMM yyyy")}</span></div>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <div className="flex -space-x-2 space-x-reverse">{collection.titleIds.slice(0, 5).map((id) => { const title = titles.find((item) => item.id === id); return title ? <span key={id} className="relative h-9 w-6 overflow-hidden rounded-md border-2 border-surface bg-surface-2"><Image src={title.poster} alt="" fill sizes="24px" className="object-cover" /></span> : null; })}</div>
                  <div className="flex gap-1"><Button variant="ghost" size="icon-sm" onClick={() => openEdit(collection)} aria-label="ویرایش مجموعه"><Edit3 /></Button><ConfirmDialog trigger={<Button variant="ghost" size="icon-sm" className="text-muted hover:text-danger" aria-label="حذف مجموعه"><Trash2 /></Button>} title={`حذف مجموعه «${collection.title}»؟`} description="مجموعه از صفحه اصلی و فیلترها حذف می‌شود؛ عنوان‌ها حذف نمی‌شوند." onConfirm={() => { deleteCollection(collection.id); toast.success("مجموعه حذف شد."); }} /></div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{editing ? "ویرایش مجموعه" : "ساخت مجموعه جدید"}</DialogTitle><DialogDescription>عنوان‌های مجموعه، ترتیب نمایش و بازه زمانی آن را مشخص کنید.</DialogDescription></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="عنوان مجموعه" htmlFor="collection-title" required><Input id="collection-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="مثلاً: انتخاب سردبیر" /></FormField>
              <FormField label="نامک" htmlFor="collection-slug" required><div className="flex gap-2"><Input id="collection-slug" dir="ltr" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="editors-choice" /><Button type="button" variant="secondary" size="icon" onClick={() => setForm({ ...form, slug: slugify(form.title) })} aria-label="ساخت نامک"><Save /></Button></div></FormField>
            </div>
            <FormField label="توضیحات" htmlFor="collection-description" required><Textarea id="collection-description" rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="توضیح کوتاه درباره این مجموعه..." /></FormField>
            <ImageUpload label="تصویر مجموعه (۱۶:۹)" value={form.image} onChange={(value) => setForm({ ...form, image: value })} aspect="backdrop" />
            <FormField label="عنوان‌های مجموعه" error={form.titleIds.length === 0 && error ? "حداقل یک عنوان انتخاب کنید." : undefined} hint={`${formatNumber(form.titleIds.length)} عنوان انتخاب شده`} required>
              <div className="max-h-52 overflow-y-auto rounded-xl border border-border bg-surface-2/40 p-3"><MultiSelectChips ariaLabel="عنوان‌های مجموعه" options={titles.map((title) => ({ value: title.id, label: `${title.title} (${title.type === "movie" ? "فیلم" : "سریال"})` }))} value={form.titleIds} onChange={(value) => setForm({ ...form, titleIds: value })} /></div>
            </FormField>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="ترتیب نمایش" htmlFor="collection-order" required><Input id="collection-order" type="number" min={1} dir="ltr" value={form.order} onChange={(event) => setForm({ ...form, order: Number(event.target.value) })} /></FormField>
              <FormField label="شروع نمایش" htmlFor="collection-start" required><Input id="collection-start" type="date" dir="ltr" value={form.startsAt} onChange={(event) => setForm({ ...form, startsAt: event.target.value })} /></FormField>
              <FormField label="پایان نمایش" htmlFor="collection-end" required><Input id="collection-end" type="date" dir="ltr" value={form.endsAt} onChange={(event) => setForm({ ...form, endsAt: event.target.value })} /></FormField>
            </div>
            <div className="grid gap-3 rounded-xl border border-border bg-surface-2/40 p-4 sm:grid-cols-2">
              <div className="flex items-center justify-between"><Label htmlFor="collection-visible" className="font-normal">قابل نمایش در سایت</Label><Switch id="collection-visible" checked={form.visible} onCheckedChange={(value) => setForm({ ...form, visible: value })} /></div>
              <div className="flex items-center justify-between"><Label htmlFor="collection-featured" className="font-normal">مجموعه ویژه</Label><Switch id="collection-featured" checked={form.featured} onCheckedChange={(value) => setForm({ ...form, featured: value })} /></div>
            </div>
            {error && <p role="alert" className="rounded-lg border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>}
            <DialogFooter><Button type="button" variant="secondary" onClick={() => setOpen(false)}>انصراف</Button><Button type="submit" disabled={saving}><Save /> ذخیره مجموعه</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
