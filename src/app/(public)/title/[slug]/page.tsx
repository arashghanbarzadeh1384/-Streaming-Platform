import type { Metadata } from "next";
import { TitleDetail } from "@/features/catalog/title-detail";
import { mockCatalogService } from "@/services/mock/catalog-service";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const title = await mockCatalogService.getTitleBySlug(slug);
  if (!title) return { title: "جزئیات عنوان" };
  return {
    title: title.title,
    description: title.shortDescription,
    openGraph: {
      title: title.title,
      description: title.shortDescription,
      images: [{ url: title.backdrop, width: 1920, height: 1080, alt: title.title }],
    },
  };
}

export default async function TitlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <TitleDetail slug={slug} />;
}
