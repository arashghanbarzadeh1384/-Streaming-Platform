import type { Metadata } from "next";
import { VideoPlayer } from "@/features/player/video-player";

export const metadata: Metadata = {
  title: "پخش ویدیو",
  description: "پخش‌کننده نمایشی پرده با کنترل‌های کامل و منبع ویدیوی نمونه.",
};

export default async function WatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ episode?: string | string[] }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const episodeId = Array.isArray(query.episode) ? query.episode[0] : query.episode;
  return <VideoPlayer key={`${id}-${episodeId ?? "movie"}`} titleId={id} episodeId={episodeId} />;
}
