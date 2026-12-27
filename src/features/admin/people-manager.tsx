"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Edit3, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable } from "@/components/admin/data-table";
import { FormField } from "@/components/admin/form-field";
import { ImageUpload } from "@/components/admin/image-upload";
import { MultiSelectChips } from "@/components/admin/multi-select-chips";
import { formatNumber } from "@/lib/formatters";
import { createId, sleep } from "@/lib/utils";
import { useAppStore } from "@/stores/app-store";
import type { Person } from "@/types";

const roleLabels: Record<Person["role"], string> = { actor: "بازیگر", director: "کارگردان", writer: "نویسنده", producer: "تهیه‌کننده" };
interface PersonForm { name: string; role: Person["role"]; biography: string; image: string; birthYear: number; contentIds: string[] }
const emptyForm: PersonForm = { name: "", role: "actor", biography: "", image: "/images/avatars/avatar-1.svg", birthYear: 1985, contentIds: [] };

export function PeopleManager() {
  const people = useAppStore((state) => state.people);
  const titles = useAppStore((state) => state.titles);
  const upsertPerson = useAppStore((state) => state.upsertPerson);
  const deletePerson = useAppStore((state) => state.deletePerson);
  const [roleFilter, setRoleFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Person | undefined>();
  const [form, setForm] = useState<PersonForm>(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const filtered = roleFilter === "all" ? people : people.filter((person) => person.role === roleFilter);

  function openCreate() {
    setEditing(undefined);
    setForm(emptyForm);
    setError("");
    setOpen(true);
  }

  function openEdit(person: Person) {
    setEditing(person);
    setForm({ name: person.name, role: person.role, biography: person.biography, image: person.image, birthYear: person.birthYear, contentIds: person.contentIds });
    setError("");
    setOpen(true);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (form.name.trim().length < 3) return setError("نام باید حداقل ۳ کاراکتر باشد.");
    if (form.biography.trim().length < 20) return setError("بیوگرافی باید حداقل ۲۰ کاراکتر باشد.");
    if (form.birthYear < 1900 || form.birthYear > 2020) return setError("سال تولد معتبر نیست.");
    setSaving(true);
    await sleep(350);
    upsertPerson({ id: editing?.id ?? createId("person"), name: form.name.trim(), role: form.role, biography: form.biography.trim(), image: form.image, birthYear: form.birthYear, contentIds: form.contentIds });
    setSaving(false);
    setOpen(false);
    toast.success(editing ? "اطلاعات شخص ویرایش شد." : "شخص جدید اضافه شد.");
  }

  const columns = useMemo<ColumnDef<Person, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "نام",
        cell: ({ row }) => (
          <div className="flex min-w-48 items-center gap-3">
            <Avatar className="size-10"><AvatarImage src={row.original.image} alt="" /><AvatarFallback>{row.original.name.slice(0, 1)}</AvatarFallback></Avatar>
            <div><p className="font-semibold">{row.original.name}</p><p className="mt-0.5 text-[11px] text-muted">متولد {formatNumber(row.original.birthYear)}</p></div>
          </div>
        ),
      },
      { accessorKey: "role", header: "نقش", cell: ({ row }) => <Badge variant="secondary">{roleLabels[row.original.role]}</Badge> },
      { id: "content", header: "آثار مرتبط", enableSorting: false, cell: ({ row }) => <span className="text-xs text-muted">{formatNumber(row.original.contentIds.length)} عنوان</span> },
      { accessorKey: "biography", header: "بیوگرافی", enableSorting: false, cell: ({ row }) => <p className="line-clamp-2 max-w-md text-xs leading-5 text-muted">{row.original.biography}</p> },
      {
        id: "actions",
        header: "عملیات",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex gap-1">
            <Button variant="ghost" size="icon-sm" onClick={() => openEdit(row.original)} aria-label="ویرایش شخص"><Edit3 /></Button>
            <ConfirmDialog trigger={<Button variant="ghost" size="icon-sm" className="text-muted hover:text-danger" aria-label="حذف شخص"><Trash2 /></Button>} title={`حذف «${row.original.name}»؟`} description="پروفایل این شخص از فهرست عوامل حذف می‌شود." onConfirm={() => { deletePerson(row.original.id); toast.success("شخص حذف شد."); }} />
          </div>
        ),
      },
    ],
    [deletePerson],
  );

  return (
    <div>
      <AdminPageHeader title="بازیگران و عوامل" description="پروفایل بازیگران، کارگردانان، نویسندگان و تهیه‌کنندگان را مدیریت کنید." actions={<Button onClick={openCreate}><Plus /> افزودن شخص</Button>} />
      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(row) => row.id}
        searchPlaceholder="جست‌وجوی نام یا بیوگرافی..."
        toolbar={<Select value={roleFilter} onValueChange={setRoleFilter}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">همه نقش‌ها</SelectItem>{Object.entries(roleLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select>}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{editing ? "ویرایش پروفایل" : "افزودن شخص جدید"}</DialogTitle><DialogDescription>اطلاعات هنرمند و آثار مرتبط را وارد کنید.</DialogDescription></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[150px_1fr]">
              <ImageUpload label="تصویر پروفایل" value={form.image} onChange={(value) => setForm({ ...form, image: value })} aspect="square" hint="پیش‌نمایش محلی" />
              <div className="space-y-4">
                <FormField label="نام و نام خانوادگی" htmlFor="person-name" required><Input id="person-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="نام هنرمند" /></FormField>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="نقش" required><Select value={form.role} onValueChange={(value) => setForm({ ...form, role: value as Person["role"] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(roleLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></FormField>
                  <FormField label="سال تولد" htmlFor="person-birth" required><Input id="person-birth" type="number" dir="ltr" value={form.birthYear} onChange={(event) => setForm({ ...form, birthYear: Number(event.target.value) })} /></FormField>
                </div>
              </div>
            </div>
            <FormField label="بیوگرافی" htmlFor="person-bio" required><Textarea id="person-bio" rows={4} value={form.biography} onChange={(event) => setForm({ ...form, biography: event.target.value })} placeholder="بیوگرافی کوتاه و حرفه‌ای..." /></FormField>
            <FormField label="آثار مرتبط" hint={`${formatNumber(form.contentIds.length)} عنوان انتخاب شده`}>
              <div className="max-h-44 overflow-y-auto rounded-xl border border-border bg-surface-2/40 p-3"><MultiSelectChips ariaLabel="آثار مرتبط" options={titles.map((title) => ({ value: title.id, label: title.title }))} value={form.contentIds} onChange={(value) => setForm({ ...form, contentIds: value })} /></div>
            </FormField>
            {error && <p role="alert" className="rounded-lg border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>}
            <DialogFooter><Button type="button" variant="secondary" onClick={() => setOpen(false)}>انصراف</Button><Button type="submit" disabled={saving}><Save /> ذخیره پروفایل</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
