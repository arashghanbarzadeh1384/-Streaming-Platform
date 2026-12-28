"use client";

import { useMemo, useState } from "react";
import { ContentImage as Image } from "@/components/shared/content-image";
import { Edit3, FolderKanban, Plus, Save, Trash2 } from "lucide-react";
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
import { createId, sleep } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";
import type { Category } from "@/types";

interface CategoryForm {
  name: string;
  slug: string;
  description: string;
  image: string;
  order: number;
  active: boolean;
  featured: boolean;
}

const emptyForm: CategoryForm = { name: "", slug: "", description: "", image: "/images/backdrops/backdrop-01.svg", order: 1, active: true, featured: false };

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function CategoriesManager() {
  const categories = useAppStore((state) => state.categories);
  const titles = useAppStore((state) => state.titles);
  const upsertCategory = useAppStore((state) => state.upsertCategory);
  const deleteCategory = useAppStore((state) => state.deleteCategory);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | undefined>();
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const sorted = useMemo(
    () => [...categories].sort((a, b) => a.order - b.order),
    [categories],
  );

  function openCreate() {
    setEditing(undefined);
    setForm({ ...emptyForm, order: sorted.reduce((max, item) => Math.max(max, item.order), 0) + 1 });
    setError("");
    setOpen(true);
  }

  function openEdit(item: Category) {
    setEditing(item);
    setForm({ name: item.name, slug: item.slug, description: item.description, image: item.image, order: item.order, active: item.active, featured: item.featured });
    setError("");
    setOpen(true);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (form.name.trim().length < 2) return setError("نام دسته‌بندی باید حداقل ۲ کاراکتر باشد.");
    if (!/^[a-z0-9-]+$/.test(form.slug)) return setError("نامک فقط شامل حروف کوچک انگلیسی، عدد و خط تیره است.");
    if (form.description.trim().length < 10) return setError("توضیح باید حداقل ۱۰ کاراکتر باشد.");
    if (form.order < 1) return setError("ترتیب نمایش باید حداقل ۱ باشد.");
    if (categories.some((item) => item.slug === form.slug && item.id !== editing?.id)) return setError("این نامک قبلاً استفاده شده است.");
    setSaving(true);
    await sleep(350);
    upsertCategory({ id: editing?.id ?? createId("cat"), name: form.name.trim(), slug: form.slug, description: form.description.trim(), image: form.image, order: form.order, active: form.active, featured: form.featured });
    setSaving(false);
    setOpen(false);
    toast.success(editing ? "دسته‌بندی ویرایش شد." : "دسته‌بندی جدید ساخته شد.");
  }

  return (
    <div>
      <AdminPageHeader title="مدیریت دسته‌بندی‌ها" description="دسته‌بندی‌های محتوایی مانند «پرده اورجینال» و «آخر هفته» را مدیریت کنید." actions={<Button onClick={openCreate}><Plus /> دسته‌بندی جدید</Button>} />
      {sorted.length === 0 ? <EmptyState icon={FolderKanban} title="دسته‌بندی‌ای وجود ندارد" description="اولین دسته‌بندی را بسازید." action={<Button onClick={openCreate}><Plus /> ساخت دسته‌بندی</Button>} /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sorted.map((item) => {
            const count = titles.filter((title) => title.categories.includes(item.id)).length;
            return (
              <article key={item.id} className="group overflow-hidden rounded-2xl border border-border bg-surface/55 transition-all hover:-translate-y-0.5 hover:border-border-strong">
                <div className="relative h-36 overflow-hidden bg-surface-2">
                  <Image src={item.image} alt="" fill sizes="400px" className="object-cover opacity-70 transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                  <div className="absolute start-3 top-3 flex gap-1.5"><Badge variant={item.active ? "success" : "secondary"}>{item.active ? "فعال" : "غیرفعال"}</Badge>{item.featured && <Badge>ویژه</Badge>}</div>
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 text-white"><div><h2 className="text-lg font-bold">{item.name}</h2><p className="mt-0.5 text-[11px] text-white/55" dir="ltr">/{item.slug}</p></div><Badge variant="dark">ترتیب {item.order}</Badge></div>
                </div>
                <div className="p-4">
                  <p className="line-clamp-2 min-h-10 text-sm leading-6 text-muted">{item.description}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                    <span className="text-xs text-muted">{count} عنوان مرتبط</span>
                    <div className="flex gap-1"><Button variant="ghost" size="icon-sm" onClick={() => openEdit(item)} aria-label="ویرایش دسته‌بندی"><Edit3 /></Button><ConfirmDialog trigger={<Button variant="ghost" size="icon-sm" className="text-muted hover:text-danger" aria-label="حذف دسته‌بندی"><Trash2 /></Button>} title={`حذف «${item.name}»؟`} description="دسته‌بندی از منوها و فیلترها حذف می‌شود؛ عنوان‌ها حذف نمی‌شوند." onConfirm={() => { deleteCategory(item.id); toast.success("دسته‌بندی حذف شد."); }} /></div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>{editing ? "ویرایش دسته‌بندی" : "ساخت دسته‌بندی جدید"}</DialogTitle><DialogDescription>اطلاعات دسته‌بندی و تصویر آن را وارد کنید.</DialogDescription></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="نام دسته‌بندی" htmlFor="category-name" required><Input id="category-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="مثلاً: آخر هفته" /></FormField>
              <FormField label="نامک" htmlFor="category-slug" required><div className="flex gap-2"><Input id="category-slug" dir="ltr" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="weekend" /><Button type="button" variant="secondary" size="icon" onClick={() => setForm({ ...form, slug: slugify(form.name) })} aria-label="ساخت نامک از نام"><Save /></Button></div></FormField>
            </div>
            <FormField label="توضیحات" htmlFor="category-description" required><Textarea id="category-description" rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="توضیح کوتاه درباره این دسته‌بندی..." /></FormField>
            <ImageUpload label="تصویر دسته‌بندی (۱۶:۹)" value={form.image} onChange={(value) => setForm({ ...form, image: value })} aspect="backdrop" />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="ترتیب نمایش" htmlFor="category-order" required><Input id="category-order" type="number" min={1} dir="ltr" value={form.order} onChange={(event) => setForm({ ...form, order: Number(event.target.value) })} /></FormField>
              <div className="flex flex-col justify-end gap-3 pb-1">
                <div className="flex items-center justify-between"><Label htmlFor="category-active" className="font-normal">فعال</Label><Switch id="category-active" checked={form.active} onCheckedChange={(value) => setForm({ ...form, active: value })} /></div>
                <div className="flex items-center justify-between"><Label htmlFor="category-featured" className="font-normal">دسته‌بندی ویژه</Label><Switch id="category-featured" checked={form.featured} onCheckedChange={(value) => setForm({ ...form, featured: value })} /></div>
              </div>
            </div>
            {error && <p role="alert" className="rounded-lg border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>}
            <DialogFooter><Button type="button" variant="secondary" onClick={() => setOpen(false)}>انصراف</Button><Button type="submit" disabled={saving}><Save /> ذخیره دسته‌بندی</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
