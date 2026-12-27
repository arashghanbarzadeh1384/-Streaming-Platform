import type { Metadata } from "next";
import { SeasonsManager } from "@/features/admin/seasons-manager";

export const metadata: Metadata = { title: "مدیریت فصل‌ها" };

export default async function SeriesSeasonsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SeasonsManager seriesId={id} />;
}
