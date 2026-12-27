import type { Metadata } from "next";
import { SearchContent } from "@/features/catalog/search-content";

export const metadata: Metadata = {
  title: "جست‌وجو",
  description: "در کاتالوگ فیلم و سریال پرده جست‌وجو کنید.",
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const params = await searchParams;
  const query = Array.isArray(params.q) ? params.q[0] : params.q;
  return <SearchContent initialQuery={query ?? ""} />;
}
