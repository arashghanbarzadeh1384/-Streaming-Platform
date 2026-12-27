import { describe, expect, it } from "vitest";
import { mockCatalogService } from "@/services/mock/catalog-service";
import { categories, titles } from "@/data/mock/catalog";

describe("mockCatalogService", () => {
  it("exposes a complete seeded catalog", async () => {
    const all = await mockCatalogService.getTitles();
    expect(all.filter((title) => title.type === "movie").length).toBeGreaterThanOrEqual(20);
    expect(all.filter((title) => title.type === "series").length).toBeGreaterThanOrEqual(10);
    expect((await mockCatalogService.getGenres()).length).toBeGreaterThanOrEqual(10);
    expect(categories.length).toBeGreaterThanOrEqual(8);
    expect((await mockCatalogService.getCategories()).every((category) => category.active)).toBe(true);
    expect((await mockCatalogService.getCollections()).length).toBeGreaterThanOrEqual(5);
  });

  it("filters by type, genre, year, rating, and query", async () => {
    const movies = await mockCatalogService.getTitles({ type: "movie" });
    expect(movies.length).toBeGreaterThan(0);
    expect(movies.every((title) => title.type === "movie")).toBe(true);

    const crime = await mockCatalogService.getTitles({ genre: "g-crime" });
    expect(crime.length).toBeGreaterThan(0);
    expect(crime.every((title) => title.genres.includes("g-crime"))).toBe(true);

    const year = String(titles[0].releaseYear);
    const byYear = await mockCatalogService.getTitles({ year });
    expect(byYear.length).toBeGreaterThan(0);
    expect(byYear.every((title) => String(title.releaseYear) === year)).toBe(true);

    const rated = await mockCatalogService.getTitles({ minRating: 8.5 });
    expect(rated.length).toBeGreaterThan(0);
    expect(rated.every((title) => title.rating >= 8.5)).toBe(true);

    const search = await mockCatalogService.search(titles[0].originalTitle);
    expect(search.some((title) => title.id === titles[0].id)).toBe(true);
  });

  it("sorts results by rating and newest release year", async () => {
    const byRating = await mockCatalogService.getTitles({ sort: "rating" });
    expect(byRating.every((title, index) => index === 0 || byRating[index - 1].rating >= title.rating)).toBe(true);

    const newest = await mockCatalogService.getTitles({ sort: "newest" });
    expect(newest.every((title, index) => index === 0 || newest[index - 1].releaseYear >= title.releaseYear)).toBe(true);
  });

  it("resolves details and related titles without leaking the current title", async () => {
    const current = titles[0];
    expect(await mockCatalogService.getTitleBySlug(current.slug)).toMatchObject({ id: current.id });
    expect(await mockCatalogService.getTitleById(current.id)).toMatchObject({ id: current.id });
    expect(await mockCatalogService.getTitleBySlug("missing-title")).toBeNull();

    const related = await mockCatalogService.getRelated(current.id, 5);
    expect(related.length).toBeLessThanOrEqual(5);
    expect(related.every((title) => title.id !== current.id)).toBe(true);
  });

  it("returns visible collections and active categories in display order", async () => {
    const collections = await mockCatalogService.getCollections();
    expect(collections.every((collection) => collection.visible)).toBe(true);
    expect(collections.map((collection) => collection.order)).toEqual(
      [...collections].map((collection) => collection.order).sort((a, b) => a - b),
    );

    const categories = await mockCatalogService.getCategories();
    expect(categories.every((category) => category.active)).toBe(true);
    expect(categories.map((category) => category.order)).toEqual(
      [...categories].map((category) => category.order).sort((a, b) => a - b),
    );
  });
});
