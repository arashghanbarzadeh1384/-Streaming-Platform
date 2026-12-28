"use client";

import { useMemo, useState } from "react";
import { ContentImage as Image } from "@/components/shared/content-image";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Archive, Copy, Eye, MoreHorizontal, Pencil, Plus, Send, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { DataTable } from "@/components/admin/data-table";
import { StatusBadge } from "@/components/admin/status-badge";
import { Rating } from "@/components/streaming/rating";
import { CONTENT_TYPE_LABELS } from "@/lib/constants";
import { formatCompact, formatDate, formatNumber } from "@/lib/formatters";
import { useAppStore } from "@/stores/app-store";
import type { Title } from "@/types";

export function TitlesTable({ initialSearch = "" }: { initialSearch?: string }) {
  const titles = useAppStore((state) => state.titles);
  const genres = useAppStore((state) => state.genres);
  const deleteTitles = useAppStore((state) => state.deleteTitles);
  const duplicateTitle = useAppStore((state) => state.duplicateTitle);
  const setTitleStatus = useAppStore((state) => state.setTitleStatus);
  const toggleTitleFeatured = useAppStore((state) => state.toggleTitleFeatured);
  const [typeFilter, setTypeFilter] = useState("all");
  const [genreFilter, setGenreFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [preview, setPreview] = useState<Title | null>(null);

  const filtered = useMemo(
    () =>
      titles.filter((title) => {
        if (typeFilter !== "all" && title.type !== typeFilter) return false;
        if (genreFilter !== "all" && !title.genres.includes(genreFilter)) return false;
        if (statusFilter !== "all" && title.status !== statusFilter) return false;
        return true;
      }),
    [titles, typeFilter, genreFilter, statusFilter],
  );

  const columns = useMemo<ColumnDef<Title, unknown>[]>(
    () => [
      {
        accessorKey: "title",
        header: "عنوان",
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex min-w-56 items-center gap-3">
              <Link href={`/admin/titles/${item.id}/edit`} className="relative h-16 w-11 shrink-0 overflow-hidden rounded-lg bg-surface-2"><Image src={item.poster} alt="" fill sizes="44px" className="object-cover" /></Link>
              <div className="min-w-0">
                <Link href={`/admin/titles/${item.id}/edit`} className="block truncate font-semibold hover:text-primary">{item.title}</Link>
                <p className="mt-0.5 truncate text-[11px] text-muted" dir="ltr">{item.originalTitle}</p>
                <p className="mt-1 text-[10px] text-muted-2">{formatNumber(item.releaseYear)} · {item.type === "series" ? `${formatNumber(item.seasons?.length ?? 0)} فصل` : `${formatNumber(item.runtime)} دقیقه`}</p>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "type",
        header: "نوع",
        cell: ({ row }) => <Badge variant="secondary">{CONTENT_TYPE_LABELS[row.original.type]}</Badge>,
      },
      {
        id: "genre",
        header: "ژانر",
        enableSorting: false,
        cell: ({ row }) => {
          const names = genres.filter((genre) => row.original.genres.includes(genre.id)).slice(0, 2).map((genre) => genre.name);
          return <span className="whitespace-nowrap text-xs text-muted">{names.join("، ")}{row.original.genres.length > 2 ? " …" : ""}</span>;
        },
      },
      {
        accessorKey: "status",
        header: "وضعیت",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "featured",
        header: "ویژه",
        cell: ({ row }) => <Switch checked={row.original.featured} onCheckedChange={() => toggleTitleFeatured(row.original.id)} aria-label={`وضعیت ویژه ${row.original.title}`} />,
      },
      {
        accessorKey: "rating",
        header: "امتیاز",
        cell: ({ row }) => <Rating value={row.original.rating} />,
      },
      {
        accessorKey: "views",
        header: "بازدید",
        cell: ({ row }) => <span className="whitespace-nowrap text-xs text-muted">{formatCompact(row.original.views)}</span>,
      },
      {
        id: "actions",
        header: "عملیات",
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center gap-1">
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`عملیات ${item.title}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-52">
                  <DropdownMenuLabel>عملیات سریع</DropdownMenuLabel>
                  <DropdownMenuItem asChild><Link href={`/admin/titles/${item.id}/edit`}><Pencil /> ویرایش عنوان</Link></DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setPreview(item)}><Eye /> پیش‌نمایش</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { duplicateTitle(item.id); toast.success("نسخه پیش‌نویس کپی ساخته شد."); }}><Copy /> کپی عنوان</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {item.status === "published" ? (
                    <DropdownMenuItem onClick={() => { setTitleStatus([item.id], "draft"); toast.success("عنوان به پیش‌نویس منتقل شد."); }}><Archive /> انتقال به پیش‌نویس</DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem onClick={() => { setTitleStatus([item.id], "published"); toast.success("عنوان منتشر شد."); }}><Send /> انتشار عنوان</DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={() => { toggleTitleFeatured(item.id); toast.success("وضعیت ویژه تغییر کرد."); }}><Star /> تغییر وضعیت ویژه</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <ConfirmDialog
                trigger={<Button variant="ghost" size="icon-sm" className="text-muted hover:text-danger" aria-label={`حذف ${item.title}`}><Trash2 /></Button>}
                title={`حذف «${item.title}»؟`}
                description="این عنوان از کاتالوگ نمایشی حذف می‌شود. این عملیات قابل بازگشت نیست."
                onConfirm={() => { deleteTitles([item.id]); toast.success("عنوان حذف شد."); }}
              />
            </div>
          );
        },
      },
    ],
    [deleteTitles, duplicateTitle, genres, setTitleStatus, toggleTitleFeatured],
  );

  return (
    <div>
      <AdminPageHeader
        title="مدیریت عنوان‌ها"
        description="همه فیلم‌ها و سریال‌های کاتالوگ را جست‌وجو، فیلتر و مدیریت کنید."
        actions={<Button asChild><Link href="/admin/titles/new"><Plus /> افزودن عنوان</Link></Button>}
      />
      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(row) => row.id}
        initialSearch={initialSearch}
        searchPlaceholder="جست‌وجوی عنوان، نام اصلی، کارگردان..."
        initialSorting={[{ id: "views", desc: true }]}
        pageSize={8}
        toolbar={
          <>
            <Select value={typeFilter} onValueChange={setTypeFilter}><SelectTrigger className="w-32"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">همه انواع</SelectItem><SelectItem value="movie">فیلم</SelectItem><SelectItem value="series">سریال</SelectItem></SelectContent></Select>
            <Select value={genreFilter} onValueChange={setGenreFilter}><SelectTrigger className="w-36"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">همه ژانرها</SelectItem>{genres.map((genre) => <SelectItem key={genre.id} value={genre.id}>{genre.name}</SelectItem>)}</SelectContent></Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}><SelectTrigger className="w-36"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">همه وضعیت‌ها</SelectItem><SelectItem value="published">منتشرشده</SelectItem><SelectItem value="draft">پیش‌نویس</SelectItem><SelectItem value="scheduled">زمان‌بندی‌شده</SelectItem></SelectContent></Select>
            {(typeFilter !== "all" || genreFilter !== "all" || statusFilter !== "all") && <Button variant="ghost" size="sm" onClick={() => { setTypeFilter("all"); setGenreFilter("all"); setStatusFilter("all"); }}>پاک کردن فیلترها</Button>}
          </>
        }
        bulkActions={(rows, clear) => {
          const ids = rows.map((row) => row.id);
          return (
            <>
              <Button size="sm" variant="secondary" onClick={() => { setTitleStatus(ids, "published"); toast.success(`${formatNumber(ids.length)} عنوان منتشر شد.`); clear(); }}><Send /> انتشار</Button>
              <Button size="sm" variant="secondary" onClick={() => { setTitleStatus(ids, "draft"); toast.success(`${formatNumber(ids.length)} عنوان به پیش‌نویس رفت.`); clear(); }}><Archive /> پیش‌نویس</Button>
              <ConfirmDialog
                trigger={<Button size="sm" variant="danger"><Trash2 /> حذف</Button>}
                title={`حذف ${formatNumber(ids.length)} عنوان؟`}
                description="همه عنوان‌های انتخاب‌شده از کاتالوگ نمایشی حذف می‌شوند."
                onConfirm={() => { deleteTitles(ids); clear(); toast.success("عنوان‌های انتخاب‌شده حذف شدند."); }}
              />
            </>
          );
        }}
      />

      <Dialog open={Boolean(preview)} onOpenChange={(open) => { if (!open) setPreview(null); }}>
        <DialogContent className="max-w-2xl p-0 sm:p-0">
          {preview && (
            <>
              <div className="relative aspect-video overflow-hidden rounded-t-2xl bg-surface-2">
                <Image src={preview.backdrop} alt="" fill sizes="640px" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end gap-4 p-5 text-white">
                  <div className="relative hidden h-28 w-20 shrink-0 overflow-hidden rounded-lg border border-white/15 sm:block"><Image src={preview.poster} alt="" fill sizes="80px" className="object-cover" /></div>
                  <div><div className="mb-2 flex gap-2"><Badge variant="dark">{CONTENT_TYPE_LABELS[preview.type]}</Badge><Badge variant="dark">{preview.quality}</Badge></div><h2 className="text-2xl font-black">{preview.title}</h2><p className="mt-1 text-xs text-white/60">{preview.originalTitle} · {formatNumber(preview.releaseYear)}</p></div>
                </div>
              </div>
              <div className="p-5 pt-4 sm:p-6 sm:pt-4">
                <p className="text-sm leading-7 text-muted">{preview.description}</p>
                <div className="mt-4 flex flex-wrap gap-2"><StatusBadge status={preview.status} />{preview.featured && <Badge>ویژه</Badge>}{preview.exclusive && <Badge>پرده اورجینال</Badge>}{genres.filter((genre) => preview.genres.includes(genre.id)).map((genre) => <Badge key={genre.id} variant="secondary">{genre.name}</Badge>)}</div>
                <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-surface-2/60 p-4 text-xs sm:grid-cols-4">
                  <div><p className="text-muted-2">کارگردان</p><p className="mt-1 font-medium">{preview.director}</p></div>
                  <div><p className="text-muted-2">امتیاز</p><p className="mt-1 font-medium">{formatNumber(preview.rating)} از ۱۰</p></div>
                  <div><p className="text-muted-2">بازدید</p><p className="mt-1 font-medium">{formatCompact(preview.views)}</p></div>
                  <div><p className="text-muted-2">تاریخ افزودن</p><p className="mt-1 font-medium">{formatDate(preview.createdAt, "d MMM yyyy")}</p></div>
                </div>
                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <Button variant="secondary" onClick={() => setPreview(null)}>بستن</Button>
                  <Button asChild><Link href={`/title/${preview.slug}`} target="_blank"><Eye /> مشاهده صفحه عمومی</Link></Button>
                  <Button asChild><Link href={`/admin/titles/${preview.id}/edit`}><Pencil /> ویرایش</Link></Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
