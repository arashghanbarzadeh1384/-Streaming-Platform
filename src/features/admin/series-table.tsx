"use client";

import { useMemo, useState } from "react";
import { ContentImage as Image } from "@/components/shared/content-image";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { Archive, Clapperboard, ExternalLink, MoreHorizontal, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Rating } from "@/components/streaming/rating";
import { formatCompact, formatNumber } from "@/lib/formatters";
import { useAppStore } from "@/stores/app-store";
import type { Title } from "@/types";

export function SeriesTable() {
  const series = useAppStore((state) => state.titles.filter((title) => title.type === "series"));
  const deleteTitles = useAppStore((state) => state.deleteTitles);
  const setTitleStatus = useAppStore((state) => state.setTitleStatus);
  const [statusFilter, setStatusFilter] = useState("all");
  const filtered = statusFilter === "all" ? series : series.filter((item) => item.status === statusFilter);

  const columns = useMemo<ColumnDef<Title, unknown>[]>(
    () => [
      {
        accessorKey: "title",
        header: "سریال",
        cell: ({ row }) => (
          <div className="flex min-w-56 items-center gap-3">
            <Link href={`/admin/titles/${row.original.id}/edit`} className="relative h-16 w-11 shrink-0 overflow-hidden rounded-lg bg-surface-2"><Image src={row.original.poster} alt="" fill sizes="44px" className="object-cover" /></Link>
            <div className="min-w-0"><Link href={`/admin/titles/${row.original.id}/edit`} className="block truncate font-semibold hover:text-primary">{row.original.title}</Link><p className="mt-0.5 truncate text-[11px] text-muted" dir="ltr">{row.original.originalTitle}</p><p className="mt-1 text-[10px] text-muted-2">{formatNumber(row.original.releaseYear)} · {formatNumber(row.original.seasons?.length ?? 0)} فصل</p></div>
          </div>
        ),
      },
      {
        id: "seasons",
        header: "فصل‌ها",
        cell: ({ row }) => <Badge variant="secondary">{formatNumber(row.original.seasons?.length ?? 0)} فصل</Badge>,
      },
      {
        id: "episodes",
        header: "قسمت‌ها",
        cell: ({ row }) => <span className="text-sm">{formatNumber(row.original.seasons?.reduce((sum, season) => sum + season.episodes.length, 0) ?? 0)}</span>,
      },
      { accessorKey: "status", header: "وضعیت", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { accessorKey: "rating", header: "امتیاز", cell: ({ row }) => <Rating value={row.original.rating} /> },
      { accessorKey: "views", header: "بازدید", cell: ({ row }) => <span className="text-xs text-muted">{formatCompact(row.original.views)}</span> },
      {
        id: "actions",
        header: "عملیات",
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center gap-1">
              <Button size="sm" variant="secondary" asChild><Link href={`/admin/series/${item.id}/seasons`}><Clapperboard /> فصل‌ها</Link></Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`عملیات ${item.title}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-52">
                  <DropdownMenuLabel>عملیات سریال</DropdownMenuLabel>
                  <DropdownMenuItem asChild><Link href={`/admin/series/${item.id}/episodes`}><Clapperboard /> مدیریت قسمت‌ها</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href={`/admin/titles/${item.id}/edit`}><Pencil /> ویرایش اطلاعات</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href={`/title/${item.slug}`} target="_blank"><ExternalLink /> مشاهده صفحه عمومی</Link></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => { setTitleStatus([item.id], item.status === "published" ? "draft" : "published"); toast.success(item.status === "published" ? "سریال به پیش‌نویس رفت." : "سریال منتشر شد."); }}>{item.status === "published" ? <><Archive /> انتقال به پیش‌نویس</> : <><Send /> انتشار سریال</>}</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <ConfirmDialog
                trigger={<Button variant="ghost" size="icon-sm" className="text-muted hover:text-danger" aria-label={`حذف ${item.title}`}><Trash2 /></Button>}
                title={`حذف سریال «${item.title}»؟`}
                description="سریال و همه فصل‌ها و قسمت‌های آن از کاتالوگ نمایشی حذف می‌شوند."
                onConfirm={() => { deleteTitles([item.id]); toast.success("سریال حذف شد."); }}
              />
            </div>
          );
        },
      },
    ],
    [deleteTitles, setTitleStatus],
  );

  return (
    <div>
      <AdminPageHeader title="مدیریت سریال‌ها" description="سریال‌ها، فصل‌ها و قسمت‌های کاتالوگ را مدیریت کنید." actions={<Button asChild><Link href="/admin/titles/new"><Plus /> افزودن سریال جدید</Link></Button>} />
      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(row) => row.id}
        initialSorting={[{ id: "views", desc: true }]}
        searchPlaceholder="جست‌وجوی سریال..."
        toolbar={<Select value={statusFilter} onValueChange={setStatusFilter}><SelectTrigger className="w-36"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">همه وضعیت‌ها</SelectItem><SelectItem value="published">منتشرشده</SelectItem><SelectItem value="draft">پیش‌نویس</SelectItem><SelectItem value="scheduled">زمان‌بندی‌شده</SelectItem></SelectContent></Select>}
        bulkActions={(rows, clear) => {
          const ids = rows.map((row) => row.id);
          return (
            <>
              <Button size="sm" variant="secondary" onClick={() => { setTitleStatus(ids, "published"); toast.success("سریال‌های انتخاب‌شده منتشر شدند."); clear(); }}><Send /> انتشار</Button>
              <Button size="sm" variant="secondary" onClick={() => { setTitleStatus(ids, "draft"); toast.success("سریال‌ها به پیش‌نویس رفتند."); clear(); }}><Archive /> پیش‌نویس</Button>
              <ConfirmDialog trigger={<Button size="sm" variant="danger"><Trash2 /> حذف</Button>} title={`حذف ${formatNumber(ids.length)} سریال؟`} description="همه فصل‌ها و قسمت‌های سریال‌های انتخاب‌شده نیز حذف می‌شوند." onConfirm={() => { deleteTitles(ids); clear(); toast.success("سریال‌ها حذف شدند."); }} />
            </>
          );
        }}
      />
    </div>
  );
}
