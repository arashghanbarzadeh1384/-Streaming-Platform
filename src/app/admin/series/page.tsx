import type { Metadata } from "next";
import { SeriesTable } from "@/features/admin/series-table";

export const metadata: Metadata = { title: "مدیریت سریال‌ها" };

export default function AdminSeriesPage() {
  return <SeriesTable />;
}
