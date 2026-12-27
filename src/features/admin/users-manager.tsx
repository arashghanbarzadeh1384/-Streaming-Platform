"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Ban, CheckCircle2, Eye, MoreHorizontal, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable } from "@/components/admin/data-table";
import { StatusBadge } from "@/components/admin/status-badge";
import { formatDate, formatDuration, formatNumber, formatRelative } from "@/lib/formatters";
import { useAppStore } from "@/stores/app-store";
import type { User } from "@/types";

export function UsersManager() {
  const users = useAppStore((state) => state.users);
  const plans = useAppStore((state) => state.plans);
  const subscriptions = useAppStore((state) => state.subscriptions);
  const deleteUser = useAppStore((state) => state.deleteUser);
  const toggleUserStatus = useAppStore((state) => state.toggleUserStatus);
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [selected, setSelected] = useState<User | null>(null);
  const filtered = users.filter((user) => (statusFilter === "all" || user.status === statusFilter) && (planFilter === "all" || user.planId === planFilter));

  const columns = useMemo<ColumnDef<User, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "کاربر",
        cell: ({ row }) => (
          <div className="flex min-w-52 items-center gap-3">
            <Avatar className="size-10"><AvatarImage src={row.original.avatar} alt="" /><AvatarFallback>{row.original.name.slice(0, 1)}</AvatarFallback></Avatar>
            <div className="min-w-0"><p className="truncate font-semibold">{row.original.name}</p><p className="mt-0.5 truncate text-[11px] text-muted" dir="ltr">{row.original.email}</p></div>
          </div>
        ),
      },
      { accessorKey: "status", header: "وضعیت", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { accessorKey: "planId", header: "اشتراک", cell: ({ row }) => <Badge variant="secondary">{plans.find((plan) => plan.id === row.original.planId)?.name ?? "بدون پلن"}</Badge> },
      { id: "profiles", header: "پروفایل‌ها", cell: ({ row }) => <span className="text-xs text-muted">{formatNumber(row.original.profiles.length)} پروفایل</span> },
      { accessorKey: "watchMinutes", header: "زمان تماشا", cell: ({ row }) => <span className="whitespace-nowrap text-xs text-muted">{formatDuration(row.original.watchMinutes)}</span> },
      { accessorKey: "joinedAt", header: "تاریخ عضویت", cell: ({ row }) => <span className="whitespace-nowrap text-xs text-muted">{formatDate(row.original.joinedAt, "d MMM yyyy")}</span> },
      {
        id: "actions",
        header: "عملیات",
        enableSorting: false,
        cell: ({ row }) => {
          const user = row.original;
          return (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon-sm" onClick={() => setSelected(user)} aria-label={`مشاهده پروفایل ${user.name}`}><Eye /></Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="عملیات کاربر"><MoreHorizontal /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                  <DropdownMenuLabel>مدیریت کاربر</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => setSelected(user)}><UserRound /> مشاهده پروفایل</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { toggleUserStatus(user.id); toast.success(user.status === "active" ? "حساب کاربر معلق شد." : "حساب کاربر فعال شد."); }}>{user.status === "active" ? <><Ban /> تعلیق حساب</> : <><CheckCircle2 /> فعال‌سازی حساب</>}</DropdownMenuItem>
                  <DropdownMenuSeparator />
                </DropdownMenuContent>
              </DropdownMenu>
              <ConfirmDialog trigger={<Button variant="ghost" size="icon-sm" className="text-muted hover:text-danger" aria-label={`حذف ${user.name}`}><Trash2 /></Button>} title={`حذف حساب «${user.name}»؟`} description="حساب کاربر و پروفایل‌های نمایشی او حذف می‌شوند. این عملیات قابل بازگشت نیست." onConfirm={() => { deleteUser(user.id); toast.success("کاربر حذف شد."); }} />
            </div>
          );
        },
      },
    ],
    [deleteUser, plans, toggleUserStatus],
  );

  const selectedPlan = selected ? plans.find((plan) => plan.id === selected.planId) : undefined;
  const selectedSubscription = selected ? subscriptions.find((subscription) => subscription.userId === selected.id) : undefined;

  return (
    <div>
      <AdminPageHeader title="مدیریت کاربران" description="حساب‌های کاربری، پروفایل‌ها، اشتراک‌ها و فعالیت تماشای کاربران را مدیریت کنید." />
      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(row) => row.id}
        searchPlaceholder="جست‌وجوی نام یا ایمیل..."
        initialSorting={[{ id: "joinedAt", desc: true }]}
        toolbar={
          <>
            <Select value={statusFilter} onValueChange={setStatusFilter}><SelectTrigger className="w-36"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">همه وضعیت‌ها</SelectItem><SelectItem value="active">فعال</SelectItem><SelectItem value="suspended">معلق</SelectItem></SelectContent></Select>
            <Select value={planFilter} onValueChange={setPlanFilter}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">همه پلن‌ها</SelectItem>{plans.map((plan) => <SelectItem key={plan.id} value={plan.id}>{plan.name}</SelectItem>)}</SelectContent></Select>
          </>
        }
        bulkActions={(rows, clear) => {
          const ids = rows.map((row) => row.id);
          return (
            <>
              <Button size="sm" variant="secondary" onClick={() => { rows.filter((user) => user.status === "suspended").forEach((user) => toggleUserStatus(user.id)); toast.success("کاربران انتخاب‌شده فعال شدند."); clear(); }}><CheckCircle2 /> فعال‌سازی</Button>
              <Button size="sm" variant="secondary" onClick={() => { rows.filter((user) => user.status === "active").forEach((user) => toggleUserStatus(user.id)); toast.success("کاربران انتخاب‌شده معلق شدند."); clear(); }}><Ban /> تعلیق</Button>
              <ConfirmDialog trigger={<Button size="sm" variant="danger"><Trash2 /> حذف</Button>} title={`حذف ${formatNumber(ids.length)} کاربر؟`} description="حساب‌های انتخاب‌شده و پروفایل‌هایشان حذف می‌شوند." onConfirm={() => { ids.forEach((id) => deleteUser(id)); clear(); toast.success("کاربران حذف شدند."); }} />
            </>
          );
        }}
      />

      <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="max-w-2xl">
          {selected && (
            <>
              <DialogHeader><DialogTitle>پروفایل کاربر</DialogTitle><DialogDescription>اطلاعات حساب، اشتراک و پروفایل‌های نمایشی</DialogDescription></DialogHeader>
              <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface-2/50 p-4 sm:flex-row sm:items-center">
                <Avatar className="size-16 border-2"><AvatarImage src={selected.avatar} alt="" /><AvatarFallback>{selected.name.slice(0, 1)}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold">{selected.name}</h2><StatusBadge status={selected.status} />{selected.role === "admin" && <Badge><ShieldCheck className="size-3" /> مدیر</Badge>}</div><p className="mt-1 text-sm text-muted" dir="ltr">{selected.email}</p><p className="mt-1 text-[11px] text-muted-2">عضو از {formatDate(selected.joinedAt, "d MMMM yyyy")} · آخرین فعالیت {formatRelative(selected.lastActive)}</p></div>
                <Button variant="secondary" size="sm" onClick={() => { toggleUserStatus(selected.id); setSelected({ ...selected, status: selected.status === "active" ? "suspended" : "active" }); toast.success("وضعیت حساب تغییر کرد."); }}>{selected.status === "active" ? <><Ban /> تعلیق</> : <><CheckCircle2 /> فعال‌سازی</>}</Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-surface/60 p-4"><p className="text-[11px] text-muted">اشتراک</p><p className="mt-1 font-bold">{selectedPlan?.name ?? "بدون پلن"}</p><div className="mt-2">{selectedSubscription ? <StatusBadge status={selectedSubscription.status} /> : <Badge variant="secondary">بدون اشتراک</Badge>}</div></div>
                <div className="rounded-xl border border-border bg-surface/60 p-4"><p className="text-[11px] text-muted">زمان تماشا</p><p className="mt-1 font-bold">{formatDuration(selected.watchMinutes)}</p><p className="mt-2 text-[11px] text-muted-2">مجموع فعالیت نمایشی</p></div>
                <div className="rounded-xl border border-border bg-surface/60 p-4"><p className="text-[11px] text-muted">پروفایل‌ها</p><p className="mt-1 font-bold">{formatNumber(selected.profiles.length)} پروفایل</p><p className="mt-2 text-[11px] text-muted-2">{selected.profiles.filter((profile) => profile.kids).length} پروفایل کودک</p></div>
              </div>
              {selectedSubscription && (
                <div className="rounded-xl border border-border bg-surface/60 p-4 text-sm">
                  <div className="flex items-center justify-between"><span className="text-muted">دوره اشتراک</span><span className="font-medium">{formatDate(selectedSubscription.startedAt, "d MMM yyyy")} تا {formatDate(selectedSubscription.expiresAt, "d MMM yyyy")}</span></div>
                  <div className="mt-2 flex items-center justify-between"><span className="text-muted">تمدید خودکار</span><span>{selectedSubscription.autoRenew ? "فعال" : "غیرفعال"}</span></div>
                </div>
              )}
              <div>
                <p className="mb-2 text-sm font-bold">پروفایل‌های کاربر</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {selected.profiles.map((profile) => (
                    <div key={profile.id} className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/40 p-3">
                      <Avatar className="size-9"><AvatarImage src={profile.avatar} alt="" /><AvatarFallback>{profile.name.slice(0, 1)}</AvatarFallback></Avatar>
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{profile.name}</p><p className="mt-0.5 text-[11px] text-muted">{profile.language === "fa" ? "فارسی" : "English"} · {profile.quality === "auto" ? "کیفیت خودکار" : profile.quality}</p></div>
                      {profile.kids && <Badge variant="warning">کودکان</Badge>}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex justify-end"><Button variant="secondary" onClick={() => setSelected(null)}>بستن</Button></div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
