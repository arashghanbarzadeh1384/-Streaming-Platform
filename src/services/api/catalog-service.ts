import { api } from "@/lib/api/client";
import { isApiEnabled } from "@/lib/api/config";
import type { Paginated } from "@/lib/api/types";
import { mockCatalogService } from "@/services/mock/catalog-service";
import type { CatalogService } from "@/services/interfaces/catalog-service";
import type {
  CatalogFilters,
  Category,
  Collection,
  Genre,
  Title,
} from "@/types";

interface ApiCollection extends Collection {
  items?: Title[];
  itemCount?: number;
}

function buildQuery(
  filters: CatalogFilters = {},
  extra: Record<string, string | number | undefined> = {},
) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.type && filters.type !== "all") params.set("type", filters.type);
  if (filters.genre) params.set("genre", filters.genre);
  if (filters.year && filters.year !== "all") params.set("year", filters.year);
  if (filters.minRating) params.set("minRating", String(filters.minRating));
  if (filters.sort) params.set("sort", filters.sort);
  for (const [key, value] of Object.entries(extra)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

function toCollection(collection: ApiCollection): Collection {
  return {
    id: collection.id,
    title: collection.title,
    slug: collection.slug,
    description: collection.description,
    image: collection.image,
    titleIds: collection.titleIds ?? [],
    order: collection.order,
    visible: collection.visible,
    featured: collection.featured,
    startsAt: collection.startsAt,
    endsAt: collection.endsAt,
  };
}

/** Runs an API call and silently degrades to the bundled demo data if the API is unreachable. */
async function withFallback<T>(
  primary: () => Promise<T>,
  fallback: () => Promise<T>,
): Promise<T> {
  if (!isApiEnabled()) return fallback();
  try {
    return await primary();
  } catch {
    return fallback();
  }
}

/**
 * API-backed catalog adapter. Every method prefers the live backend and falls back
 * to the mock service so the storefront keeps working when the API is down.
 */
export const apiCatalogService: CatalogService = {
  async getTitles(filters) {
    return withFallback(
      async () => {
        const result = await api.get<Paginated<Title>>(
          `/titles${buildQuery(filters, { pageSize: 100 })}`,
        );
        return result.items;
      },
      () => mockCatalogService.getTitles(filters),
    );
  },
  async getTitleBySlug(slug) {
    return withFallback(
      () => api.get<Title>(`/titles/${encodeURIComponent(slug)}`),
      () => mockCatalogService.getTitleBySlug(slug),
    ).catch(() => null);
  },
  async getTitleById(id) {
    return withFallback(
      async () => {
        const result = await api.get<Paginated<Title>>(`/titles?pageSize=200`);
        return result.items.find((title) => title.id === id) ?? null;
      },
      () => mockCatalogService.getTitleById(id),
    ).catch(() => null);
  },
  async getFeatured() {
    return withFallback(
      () => api.get<Title[]>("/catalog/featured"),
      () => mockCatalogService.getFeatured(),
    );
  },
  async getCollections() {
    return withFallback(
      async () =>
        (await api.get<ApiCollection[]>("/catalog/collections")).map(
          toCollection,
        ),
      () => mockCatalogService.getCollections(),
    );
  },
  async getGenres() {
    return withFallback(
      () => api.get<Genre[]>("/catalog/genres"),
      () => mockCatalogService.getGenres(),
    );
  },
  async getCategories() {
    return withFallback(
      () => api.get<Category[]>("/catalog/categories"),
      () => mockCatalogService.getCategories(),
    );
  },
  async getRelated(titleId, limit = 8) {
    return withFallback(
      () =>
        api.get<Title[]>(
          `/titles/${encodeURIComponent(titleId)}/related?limit=${limit}`,
        ),
      () => mockCatalogService.getRelated(titleId, limit),
    );
  },
  async search(query) {
    return withFallback(
      async () =>
        (await api.get<{ titles: Title[] }>(`/search${buildQuery({ query })}`))
          .titles,
      () => mockCatalogService.search(query),
    );
  },
};

export interface CatalogSnapshot {
  titles: Title[];
  genres: Genre[];
  categories: Category[];
  collections: Collection[];
}

/**
 * Fetches the whole catalog in parallel for store hydration. Throws when the API is
 * unavailable so the caller can keep the persisted/local catalog untouched.
 */
export async function fetchCatalogSnapshot(): Promise<CatalogSnapshot> {
  const [titles, genres, categories, collections] = await Promise.all([
    api.get<Paginated<Title>>("/titles?pageSize=200"),
    api.get<Genre[]>("/catalog/genres"),
    api.get<Category[]>("/catalog/categories"),
    api.get<ApiCollection[]>("/catalog/collections"),
  ]);
  return {
    titles: titles.items,
    genres,
    categories,
    collections: collections.map(toCollection),
  };
}
