import type { Metadata } from "next";
import { BrowseContent, type BrowseInitialFilters } from "@/features/catalog/browse-content";

export const metadata: Metadata = {
  title: "کاوش فیلم‌ها و سریال‌ها",
  description: "همه فیلم‌ها و سریال‌های پرده را با فیلتر ژانر، سال، امتیاز و نوع محتوا کاوش کنید.",
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function BrowsePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const initial: BrowseInitialFilters = {
    query: first(params.q),
    type: first(params.type),
    genre: first(params.genre),
    year: first(params.year),
    rating: first(params.rating),
    sort: first(params.sort),
    category: first(params.category),
    collection: first(params.collection),
  };
  return <BrowseContent initial={initial} />;
}
