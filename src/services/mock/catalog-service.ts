import { categories, collections, genres, titles } from "@/data/mock/catalog";
import type { CatalogFilters, Title } from "@/types";
import type { CatalogService } from "@/services/interfaces/catalog-service";

function applyFilters(items: Title[], filters: CatalogFilters = {}) {
  const query = filters.query?.trim().toLocaleLowerCase("fa-IR") ?? "";
  let result = items.filter((item) => {
    const matchesQuery =
      !query ||
      [item.title, item.originalTitle, item.description, item.director, ...item.cast]
        .join(" ")
        .toLocaleLowerCase("fa-IR")
        .includes(query);
    const matchesType = !filters.type || filters.type === "all" || item.type === filters.type;
    const matchesGenre = !filters.genre || item.genres.includes(filters.genre);
    const matchesYear = !filters.year || filters.year === "all" || String(item.releaseYear) === filters.year;
    const matchesRating = !filters.minRating || item.rating >= filters.minRating;
    return matchesQuery && matchesType && matchesGenre && matchesYear && matchesRating;
  });

  switch (filters.sort) {
    case "rating":
      result = [...result].sort((a, b) => b.rating - a.rating);
      break;
    case "newest":
      result = [...result].sort((a, b) => b.releaseYear - a.releaseYear);
      break;
    case "title":
      result = [...result].sort((a, b) => a.title.localeCompare(b.title, "fa"));
      break;
    default:
      result = [...result].sort((a, b) => b.popularity - a.popularity);
  }
  return result;
}

export const mockCatalogService: CatalogService = {
  async getTitles(filters) {
    return applyFilters(titles, filters);
  },
  async getTitleBySlug(slug) {
    return titles.find((title) => title.slug === slug) ?? null;
  },
  async getTitleById(id) {
    return titles.find((title) => title.id === id) ?? null;
  },
  async getFeatured() {
    return titles.filter((title) => title.featured);
  },
  async getCollections() {
    return collections.filter((collection) => collection.visible).sort((a, b) => a.order - b.order);
  },
  async getGenres() {
    return genres;
  },
  async getCategories() {
    return categories.filter((category) => category.active).sort((a, b) => a.order - b.order);
  },
  async getRelated(titleId, limit = 8) {
    const current = titles.find((title) => title.id === titleId);
    if (!current) return [];
    return titles
      .filter((title) => title.id !== titleId)
      .map((title) => ({
        title,
        score: title.genres.filter((genre) => current.genres.includes(genre)).length * 3 + (title.type === current.type ? 2 : 0),
      }))
      .sort((a, b) => b.score - a.score || b.title.rating - a.title.rating)
      .slice(0, limit)
      .map(({ title }) => title);
  },
  async search(query) {
    return applyFilters(titles, { query, sort: "popular" });
  },
};
