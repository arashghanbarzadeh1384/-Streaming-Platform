"use client";

import { useCallback, useMemo, useState } from "react";
import { ContentImage as Image } from "@/components/shared/content-image";
import type { ColumnDef } from "@tanstack/react-table";
import { CheckCircle2, Eye, EyeOff, MoreHorizontal, ShieldAlert, Star, Trash2, XCircle } from "lucide-react";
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
import { StatCard } from "@/components/admin/stat-card";
import { StatusBadge } from "@/components/admin/status-badge";
import { REVIEW_STATUS_LABELS } from "@/lib/constants";
import { formatDate, formatNumber, formatRelative } from "@/lib/formatters";
import { useAppStore } from "@/stores/app-store";
import type { Review, ReviewStatus } from "@/types";

export function ReviewsManager() {
  const reviews = useAppStore((state) => state.reviews);
  const users = useAppStore((state) => state.users);
  const titles = useAppStore((state) => state.titles);
  const setReviewStatus = useAppStore((state) => state.setReviewStatus);
  const deleteReview = useAppStore((state) => state.deleteReview);
  const [statusFilter, setStatusFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [selected, setSelected] = useState<Review | null>(null);

  const userMap = useMemo(() => new Map(users.map((user) => [user.id, user])), [users]);
  const titleMap = useMemo(() => new Map(titles.map((title) => [title.id, title])), [titles]);
  const filtered = reviews.filter(
    (review) =>
      (statusFilter === "all" || review.status === statusFilter) &&
      (ratingFilter === "all" || review.rating === Number(ratingFilter)),
  );

  const pending = reviews.filter((review) => review.status === "pending").length;
  const approved = reviews.filter((review) => review.status === "approved").length;
  const rejected = reviews.filter((review) => review.status === "rejected").length;
  const hidden = reviews.filter((review) => review.status === "hidden").length;

  const moderate = useCallback(
    (review: Review, status: ReviewStatus) => {
      setReviewStatus(review.id, status);
      toast.success(`نظر به وضعیت «${REVIEW_STATUS_LABELS[status]}» تغییر کرد.`);
    },
    [setReviewStatus],
  );

  const columns = useMemo<ColumnDef<Review, unknown>[]>(
    () => [
      {
        accessorKey: "text",
        header: "نظر",
        cell: ({ row }) => {
          const review = row.original;
          const title = titleMap.get(review.titleId);
          const user = userMap.get(review.userId);
          return (
            <div className="flex min-w-72 items-start gap-3">
              {title && (
                <span className="relative h-14 w-10 shrink-0 overflow-hidden rounded-md bg-surface-2">
                  <Image src={title.poster} alt="" fill sizes="40px" className="object-cover" />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-primary">{title?.title ?? "عنوان حذف‌شده"}</p>
                <p className="mt-1 line-clamp-2 text-sm leading-6 text-foreground/85">{review.text}</p>
                <p className="mt-1 text-[11px] text-muted">{user?.name ?? "کاربر حذف‌شده"} · {formatRelative(review.createdAt)}</p>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "rating",
        header: "امتیاز",
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-bold text-primary">
            <Star className="size-3.5 fill-current" /> {formatNumber(row.original.rating)}
          </span>
        ),
      },
      { accessorKey: "status", header: "وضعیت", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { accessorKey: "createdAt", header: "تاریخ ثبت", cell: ({ row }) => <span className="whitespace-nowrap text-xs text-muted">{formatDate(row.original.createdAt, "d MMM yyyy")}</span> },
      {
        id: "actions",
        header: "عملیات",
        enableSorting: false,
        cell: ({ row }) => {
          const review = row.original;
          return (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon-sm" onClick={() => setSelected(review)} aria-label="مشاهده جزئیات نظر"><Eye /></Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="مدیریت نظر"><MoreHorizontal /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-44">
                  <DropdownMenuLabel>مدیریت نظر</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => moderate(review, "approved")}><CheckCircle2 /> تأیید و انتشار</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => moderate(review, "rejected")}><XCircle /> رد نظر</DropdownMenuItem>
                  {review.status === "hidden" ? (
                    <DropdownMenuItem onClick={() => moderate(review, "approved")}><Eye /> نمایش دوباره</DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem onClick={() => moderate(review, "hidden")}><EyeOff /> پنهان‌سازی</DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                </DropdownMenuContent>
              </DropdownMenu>
              <ConfirmDialog
                trigger={<Button variant="ghost" size="icon-sm" className="text-muted hover:text-danger" aria-label="حذف نظر"><Trash2 /></Button>}
                title="حذف این نظر؟"
                description="نظر انتخاب‌شده برای همیشه از داده‌های نمایشی حذف می‌شود."
                onConfirm={() => {
                  deleteReview(review.id);
                  toast.success("نظر حذف شد.");
                }}
              />
            </div>
          );
        },
      },
    ],
    [deleteReview, moderate, titleMap, userMap],
  );

  const selectedUser = selected ? userMap.get(selected.userId) : undefined;
  const selectedTitle = selected ? titleMap.get(selected.titleId) : undefined;

  return (
    <div>
      <AdminPageHeader
        title="مدیریت نظرات و دیدگاه‌ها"
        description="نظرات کاربران را بررسی، تأیید، رد یا پنهان کنید. این بخش وضعیت واقعی نظرات نمایشی را در کاتالوگ و صفحه جزئیات تغییر می‌دهد."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="در انتظار بررسی" value={formatNumber(pending)} hint="نیازمند اقدام" icon={ShieldAlert} accent="primary" />
        <StatCard title="تأییدشده" value={formatNumber(approved)} hint="قابل نمایش در سایت" icon={CheckCircle2} accent="green" />
        <StatCard title="ردشده" value={formatNumber(rejected)} hint="مخفی از کاربران" icon={XCircle} accent="secondary" />
        <StatCard title="پنهان‌شده" value={formatNumber(hidden)} hint="حفظ‌شده برای بازبینی" icon={EyeOff} accent="violet" />
      </div>

      <div className="mt-5">
        <DataTable
          data={filtered}
          columns={columns}
          getRowId={(row) => row.id}
          searchPlaceholder="جست‌وجوی متن نظر..."
          initialSorting={[{ id: "createdAt", desc: true }]}
          toolbar={
            <>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">همه وضعیت‌ها</SelectItem>
                  {(Object.keys(REVIEW_STATUS_LABELS) as ReviewStatus[]).map((status) => (
                    <SelectItem key={status} value={status}>{REVIEW_STATUS_LABELS[status]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={ratingFilter} onValueChange={setRatingFilter}>
                <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">همه امتیازها</SelectItem>
                  {[5, 4, 3, 2, 1].map((rating) => <SelectItem key={rating} value={String(rating)}>{formatNumber(rating)} ستاره</SelectItem>)}
                </SelectContent>
              </Select>
            </>
          }
          bulkActions={(rows, clear) => (
            <>
              <Button size="sm" variant="secondary" onClick={() => { rows.forEach((review) => setReviewStatus(review.id, "approved")); clear(); toast.success("نظرات انتخاب‌شده تأیید شدند."); }}><CheckCircle2 /> تأیید</Button>
              <Button size="sm" variant="secondary" onClick={() => { rows.forEach((review) => setReviewStatus(review.id, "rejected")); clear(); toast.success("نظرات انتخاب‌شده رد شدند."); }}><XCircle /> رد</Button>
              <Button size="sm" variant="secondary" onClick={() => { rows.forEach((review) => setReviewStatus(review.id, "hidden")); clear(); toast.success("نظرات انتخاب‌شده پنهان شدند."); }}><EyeOff /> پنهان‌سازی</Button>
              <ConfirmDialog trigger={<Button size="sm" variant="danger"><Trash2 /> حذف</Button>} title={`حذف ${formatNumber(rows.length)} نظر؟`} description="نظرات انتخاب‌شده از داده‌های نمایشی حذف می‌شوند." onConfirm={() => { rows.forEach((review) => deleteReview(review.id)); clear(); toast.success("نظرات انتخاب‌شده حذف شدند."); }} />
            </>
          )}
        />
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="max-w-xl">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>جزئیات نظر</DialogTitle>
                <DialogDescription>اطلاعات کاربر، عنوان مرتبط و متن کامل نظر نمایشی</DialogDescription>
              </DialogHeader>
              <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/50 p-3">
                <Avatar className="size-10"><AvatarImage src={selectedUser?.avatar} alt="" /><AvatarFallback>{selectedUser?.name.slice(0, 1) ?? "ک"}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1"><p className="font-semibold">{selectedUser?.name ?? "کاربر حذف‌شده"}</p><p className="text-[11px] text-muted" dir="ltr">{selectedUser?.email ?? "—"}</p></div>
                <StatusBadge status={selected.status} />
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/50 p-3">
                {selectedTitle && <span className="relative h-16 w-11 shrink-0 overflow-hidden rounded-md"><Image src={selectedTitle.poster} alt="" fill sizes="44px" className="object-cover" /></span>}
                <div className="min-w-0 flex-1"><p className="font-semibold">{selectedTitle?.title ?? "عنوان حذف‌شده"}</p><p className="mt-1 text-[11px] text-muted">{formatDate(selected.createdAt, "d MMMM yyyy")}</p></div>
                <Badge><Star className="fill-current" /> {formatNumber(selected.rating)}</Badge>
              </div>
              <blockquote className="rounded-xl border border-border bg-surface/60 p-4 text-sm leading-7 text-foreground/85">{selected.text}</blockquote>
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" onClick={() => { moderate(selected, "hidden"); setSelected({ ...selected, status: "hidden" }); }}><EyeOff /> پنهان‌سازی</Button>
                <Button variant="secondary" onClick={() => { moderate(selected, "rejected"); setSelected({ ...selected, status: "rejected" }); }}><XCircle /> رد</Button>
                <Button onClick={() => { moderate(selected, "approved"); setSelected({ ...selected, status: "approved" }); }}><CheckCircle2 /> تأیید</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
