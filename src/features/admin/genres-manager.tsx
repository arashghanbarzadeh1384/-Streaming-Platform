"use client";

import { useState } from "react";
import { ContentImage as Image } from "@/components/shared/content-image";
import { Edit3, Plus, Save, Tags, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Textarea } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { FormField } from "@/components/admin/form-field";
import { ImageUpload } from "@/components/admin/image-upload";
import { createId, sleep } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";
import type { Genre } from "@/types";

interface GenreForm { name: string; slug: string; description: string; artwork: string; color: string }
const emptyForm: GenreForm = { name: "", slug: "", description: "", artwork: "/images/backdrops/backdrop-01.svg", color: "#f4b860" };

function slugify(value: string) { return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""); }

export function GenresManager() {
  const genres = useAppStore((state) => state.genres);
  const titles = useAppStore((state) => state.titles);
  const upsertGenre = useAppStore((state) => state.upsertGenre);
  const deleteGenre = useAppStore((state) => state.deleteGenre);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Genre | undefined>();
  const [form, setForm] = useState<GenreForm>(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditing(undefined);
    setForm(emptyForm);
    setError("");
    setOpen(true);
  }

  function openEdit(item: Genre) {
    setEditing(item);
    setForm({ name: item.name, slug: item.slug, description: item.description, artwork: item.artwork, color: item.color });
    setError("");
    setOpen(true);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (form.name.trim().length < 2) return setError("نام ژانر باید حداقل ۲ کاراکتر باشد.");
    if (!/^[a-z0-9-]+$/.test(form.slug)) return setError("نامک فقط شامل حروف کوچک انگلیسی، عدد و خط تیره است.");
    if (form.description.trim().length < 10) return setError("توضیح ژانر باید حداقل ۱۰ کاراکتر باشد.");
    if (genres.some((item) => item.slug === form.slug && item.id !== editing?.id)) return setError("این نامک قبلاً استفاده شده است.");
    setSaving(true);
    await sleep(350);
    upsertGenre({ id: editing?.id ?? createId("genre"), name: form.name.trim(), slug: form.slug, description: form.description.trim(), artwork: form.artwork, color: form.color });
    setSaving(false);
    setOpen(false);
    toast.success(editing ? "ژانر ویرایش شد." : "ژانر جدید ساخته شد.");
  }

  return (
    <div>
      <AdminPageHeader title="مدیریت ژانرها" description="ژانرها، تصاویر و رنگ‌های نشان‌گذاری آن‌ها را مدیریت کنید." actions={<Button onClick={openCreate}><Plus /> ژانر جدید</Button>} />
      {genres.length === 0 ? <EmptyState icon={Tags} title="ژانری وجود ندارد" description="اولین ژانر را بسازید." /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {genres.map((genre) => {
            const count = titles.filter((title) => title.genres.includes(genre.id)).length;
            return (
              <article key={genre.id} className="group overflow-hidden rounded-2xl border border-border bg-surface/55 transition-all hover:-translate-y-0.5 hover:border-border-strong">
                <div className="relative h-32 overflow-hidden bg-surface-2">
                  <Image src={genre.artwork} alt="" fill sizes="320px" className="object-cover opacity-55 transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0" style={{ background: `linear-gradient(to top, rgba(0,0,0,.9), transparent), linear-gradient(120deg, ${genre.color}44, transparent)` }} />
                  <span className="absolute start-3 top-3 size-4 rounded-full border-2 border-white/40 shadow-lg" style={{ backgroundColor: genre.color }} />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white"><h2 className="text-lg font-black">{genre.name}</h2><p className="mt-0.5 text-[11px] text-white/55" dir="ltr">/{genre.slug}</p></div>
                </div>
                <div className="p-4">
                  <p className="line-clamp-2 min-h-10 text-sm leading-6 text-muted">{genre.description}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                    <Badge variant="secondary">{count} عنوان</Badge>
                    <div className="flex gap-1"><Button variant="ghost" size="icon-sm" onClick={() => openEdit(genre)} aria-label="ویرایش ژانر"><Edit3 /></Button><ConfirmDialog trigger={<Button variant="ghost" size="icon-sm" className="text-muted hover:text-danger" aria-label="حذف ژانر"><Trash2 /></Button>} title={`حذف ژانر «${genre.name}»؟`} description="ژانر از فیلترها حذف می‌شود؛ عنوان‌ها حذف نمی‌شوند." onConfirm={() => { deleteGenre(genre.id); toast.success("ژانر حذف شد."); }} /></div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>{editing ? "ویرایش ژانر" : "ساخت ژانر جدید"}</DialogTitle><DialogDescription>نام، توضیح، تصویر و رنگ ژانر را مشخص کنید.</DialogDescription></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="نام ژانر" htmlFor="genre-name" required><Input id="genre-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="مثلاً: معمایی" /></FormField>
              <FormField label="نامک" htmlFor="genre-slug" required><div className="flex gap-2"><Input id="genre-slug" dir="ltr" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="mystery" /><Button type="button" variant="secondary" size="icon" onClick={() => setForm({ ...form, slug: slugify(form.name) })} aria-label="ساخت نامک"><Save /></Button></div></FormField>
            </div>
            <FormField label="توضیحات" htmlFor="genre-description" required><Textarea id="genre-description" rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="توضیح کوتاه ژانر..." /></FormField>
            <ImageUpload label="تصویر ژانر (۱۶:۹)" value={form.artwork} onChange={(value) => setForm({ ...form, artwork: value })} aspect="backdrop" />
            <FormField label="رنگ نشان‌گذاری" htmlFor="genre-color" hint="در نمودارها و نشان‌های ژانر استفاده می‌شود."><div className="flex gap-2"><input id="genre-color" type="color" value={form.color} onChange={(event) => setForm({ ...form, color: event.target.value })} className="h-11 w-14 cursor-pointer rounded-lg border border-border bg-surface-2 p-1" /><Input dir="ltr" value={form.color} onChange={(event) => setForm({ ...form, color: event.target.value })} /></div></FormField>
            {error && <p role="alert" className="rounded-lg border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>}
            <DialogFooter><Button type="button" variant="secondary" onClick={() => setOpen(false)}>انصراف</Button><Button type="submit" disabled={saving}><Save /> ذخیره ژانر</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
