"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Bell, CalendarClock, Edit3, MoreHorizontal, Plus, Save, Send, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable } from "@/components/admin/data-table";
import { FormField } from "@/components/admin/form-field";
import { StatCard } from "@/components/admin/stat-card";
import { StatusBadge } from "@/components/admin/status-badge";
import { createId } from "@/lib/utils";
import { formatDate, formatNumber } from "@/lib/formatters";
import { useAppStore } from "@/stores/app-store";
import type { NotificationItem } from "@/types";

const audienceLabels: Record<NotificationItem["audience"], string> = {
  all: "همه کاربران",
  subscribers: "مشترکان فعال",
  "new-users": "کاربران جدید",
  kids: "پروفایل‌های کودک",
};

interface NotificationForm {
  title: string;
  description: string;
  audience: NotificationItem["audience"];
  mode: "send" | "scheduled" | "draft";
  scheduledAt: string;
}

function toDateTimeLocal(value: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

const emptyForm: NotificationForm = {
  title: "",
  description: "",
  audience: "all",
  mode: "send",
  scheduledAt: "",
};

export function NotificationsManager() {
  const notifications = useAppStore((state) => state.notifications);
  const addNotification = useAppStore((state) => state.addNotification);
  const updateNotification = useAppStore((state) => state.updateNotification);
  const deleteNotification = useAppStore((state) => state.deleteNotification);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<NotificationItem | undefined>();
  const [form, setForm] = useState<NotificationForm>(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const sent = notifications.filter((item) => item.status === "sent").length;
  const scheduled = notifications.filter((item) => item.status === "scheduled").length;
  const drafts = notifications.filter((item) => item.status === "draft").length;

  function openCreate() {
    setEditing(undefined);
    setForm({ ...emptyForm, scheduledAt: toDateTimeLocal(new Date(Date.now() + 60 * 60 * 1000).toISOString()) });
    setError("");
    setOpen(true);
  }

  function openEdit(item: NotificationItem) {
    setEditing(item);
    setForm({
      title: item.title,
      description: item.description,
      audience: item.audience,
      mode: item.status === "sent" ? "send" : item.status,
      scheduledAt: toDateTimeLocal(item.scheduledAt),
    });
    setError("");
    setOpen(true);
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (form.title.trim().length < 3) return setError("عنوان اعلان باید حداقل ۳ کاراکتر باشد.");
    if (form.description.trim().length < 10) return setError("متن اعلان باید حداقل ۱۰ کاراکتر باشد.");
    if (form.mode === "scheduled" && !form.scheduledAt) return setError("زمان ارسال اعلان زمان‌بندی‌شده را مشخص کنید.");

    const scheduledAt = form.mode === "send" ? new Date().toISOString() : form.scheduledAt ? new Date(form.scheduledAt).toISOString() : new Date().toISOString();
    const status: NotificationItem["status"] = form.mode === "send" ? "sent" : form.mode;
    setSaving(true);
    const next: NotificationItem = {
      id: editing?.id ?? createId("notif"),
      title: form.title.trim(),
      description: form.description.trim(),
      audience: form.audience,
      status,
      scheduledAt,
      createdAt: editing?.createdAt ?? new Date().toISOString(),
    };
    if (editing) updateNotification(next);
    else addNotification(next);
    setSaving(false);
    setOpen(false);
    toast.success(editing ? "اعلان ویرایش شد." : status === "sent" ? "اعلان ارسال شد." : status === "scheduled" ? "اعلان زمان‌بندی شد." : "پیش‌نویس اعلان ذخیره شد.");
  }

  const columns = useMemo<ColumnDef<NotificationItem, unknown>[]>(
    () => [
      {
        accessorKey: "title",
        header: "اعلان",
        cell: ({ row }) => (
          <div className="min-w-72">
            <p className="font-semibold">{row.original.title}</p>
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">{row.original.description}</p>
          </div>
        ),
      },
      { accessorKey: "audience", header: "مخاطب", cell: ({ row }) => <Badge variant="secondary"><Users /> {audienceLabels[row.original.audience]}</Badge> },
      { accessorKey: "status", header: "وضعیت", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { accessorKey: "scheduledAt", header: "زمان ارسال", cell: ({ row }) => <span className="whitespace-nowrap text-xs text-muted">{formatDate(row.original.scheduledAt, "d MMM yyyy · HH:mm")}</span> },
      { accessorKey: "createdAt", header: "تاریخ ایجاد", cell: ({ row }) => <span className="whitespace-nowrap text-xs text-muted">{formatDate(row.original.createdAt, "d MMM yyyy")}</span> },
      {
        id: "actions",
        header: "عملیات",
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon-sm" onClick={() => openEdit(item)} aria-label="ویرایش اعلان"><Edit3 /></Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="عملیات اعلان"><MoreHorizontal /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-44">
                  <DropdownMenuLabel>مدیریت اعلان</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => openEdit(item)}><Edit3 /> ویرایش</DropdownMenuItem>
                  {item.status !== "sent" && (
                    <DropdownMenuItem onClick={() => { updateNotification({ ...item, status: "sent", scheduledAt: new Date().toISOString() }); toast.success("اعلان همین حالا ارسال شد."); }}><Send /> ارسال فوری</DropdownMenuItem>
                  )}
                  {item.status === "draft" && (
                    <DropdownMenuItem onClick={() => { updateNotification({ ...item, status: "scheduled" }); toast.success("اعلان زمان‌بندی شد."); }}><CalendarClock /> زمان‌بندی</DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                </DropdownMenuContent>
              </DropdownMenu>
              <ConfirmDialog
                trigger={<Button variant="ghost" size="icon-sm" className="text-muted hover:text-danger" aria-label="حذف اعلان"><Trash2 /></Button>}
                title="حذف این اعلان؟"
                description="اعلان انتخاب‌شده از تاریخچه داده‌های نمایشی حذف می‌شود."
                onConfirm={() => {
                  deleteNotification(item.id);
                  toast.success("اعلان حذف شد.");
                }}
              />
            </div>
          );
        },
      },
    ],
    [deleteNotification, updateNotification],
  );

  return (
    <div>
      <AdminPageHeader
        title="مدیریت اعلان‌ها"
        description="پیام‌های محصولی را برای مخاطبان مختلف بسازید، زمان‌بندی کنید و تاریخچه ارسال را مدیریت کنید. ارسال در این نسخه نمایشی است."
        actions={<Button onClick={openCreate}><Plus /> اعلان جدید</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="ارسال‌شده" value={formatNumber(sent)} hint="در تاریخچه" icon={Send} accent="green" />
        <StatCard title="زمان‌بندی‌شده" value={formatNumber(scheduled)} hint="در انتظار ارسال" icon={CalendarClock} accent="primary" />
        <StatCard title="پیش‌نویس" value={formatNumber(drafts)} hint="آماده تکمیل" icon={Bell} accent="violet" />
      </div>

      <div className="mt-5">
        <DataTable
          data={notifications}
          columns={columns}
          getRowId={(row) => row.id}
          searchPlaceholder="جست‌وجوی عنوان یا متن اعلان..."
          initialSorting={[{ id: "createdAt", desc: true }]}
          pageSize={6}
        />
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "ویرایش اعلان" : "ساخت اعلان جدید"}</DialogTitle>
            <DialogDescription>عنوان، متن، مخاطب و زمان ارسال اعلان را مشخص کنید.</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <FormField label="عنوان اعلان" htmlFor="notification-title" required>
              <Input id="notification-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="مثلاً: قسمت‌های جدید امروز منتشر شد" />
            </FormField>
            <FormField label="متن اعلان" htmlFor="notification-description" required>
              <Textarea id="notification-description" rows={4} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="پیام کوتاه و واضح برای مخاطب..." />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="مخاطب" htmlFor="notification-audience" required>
                <Select value={form.audience} onValueChange={(value) => setForm({ ...form, audience: value as NotificationItem["audience"] })}>
                  <SelectTrigger id="notification-audience"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(audienceLabels) as NotificationItem["audience"][]).map((audience) => <SelectItem key={audience} value={audience}>{audienceLabels[audience]}</SelectItem>)}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="نحوه ارسال" htmlFor="notification-mode" required>
                <Select value={form.mode} onValueChange={(value) => setForm({ ...form, mode: value as NotificationForm["mode"] })}>
                  <SelectTrigger id="notification-mode"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="send">ارسال فوری</SelectItem>
                    <SelectItem value="scheduled">زمان‌بندی</SelectItem>
                    <SelectItem value="draft">ذخیره پیش‌نویس</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
            </div>
            {form.mode === "scheduled" && (
              <FormField label="زمان ارسال" htmlFor="notification-date" required hint="زمان بر اساس منطقه زمانی دستگاه شما ثبت می‌شود.">
                <Input id="notification-date" type="datetime-local" dir="ltr" value={form.scheduledAt} onChange={(event) => setForm({ ...form, scheduledAt: event.target.value })} />
              </FormField>
            )}
            {error && <p role="alert" className="rounded-lg border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>انصراف</Button>
              <Button type="submit" disabled={saving}><Save /> {editing ? "ذخیره تغییرات" : "ذخیره اعلان"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
