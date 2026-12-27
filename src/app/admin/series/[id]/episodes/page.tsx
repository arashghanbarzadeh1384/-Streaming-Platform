import type { Metadata } from "next";
import { EpisodesManager } from "@/features/admin/episodes-manager";

export const metadata: Metadata = { title: "مدیریت قسمت‌ها" };

export default async function SeriesEpisodesPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ season?: string | string[] }> }) {
  const { id } = await params;
  const query = await searchParams;
  const season = Array.isArray(query.season) ? query.season[0] : query.season;
  return <EpisodesManager seriesId={id} initialSeasonId={season} />;
}
