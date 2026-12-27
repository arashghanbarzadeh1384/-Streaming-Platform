import type { Metadata } from "next";
import { TitlesTable } from "@/features/admin/titles-table";

export const metadata: Metadata = { title: "مدیریت عنوان‌ها" };

export default async function AdminTitlesPage({ searchParams }: { searchParams: Promise<{ search?: string | string[] }> }) {
  const params = await searchParams;
  const search = Array.isArray(params.search) ? params.search[0] : params.search;
  return <TitlesTable initialSearch={search ?? ""} />;
}
