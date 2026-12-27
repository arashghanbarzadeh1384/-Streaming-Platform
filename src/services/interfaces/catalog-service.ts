import type { CatalogFilters, Category, Collection, Genre, Title } from "@/types";

export interface CatalogService {
  getTitles(filters?: CatalogFilters): Promise<Title[]>;
  getTitleBySlug(slug: string): Promise<Title | null>;
  getTitleById(id: string): Promise<Title | null>;
  getFeatured(): Promise<Title[]>;
  getCollections(): Promise<Collection[]>;
  getGenres(): Promise<Genre[]>;
  getCategories(): Promise<Category[]>;
  getRelated(titleId: string, limit?: number): Promise<Title[]>;
  search(query: string): Promise<Title[]>;
}
