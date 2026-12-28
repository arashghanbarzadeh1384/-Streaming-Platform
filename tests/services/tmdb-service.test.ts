import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiTmdbService } from "@/services/api/tmdb-service";
import { ApiError } from "@/lib/api/types";

function envelope(data: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify({ success: true, requestId: "r1", data }), {
    status: 200,
    headers: { "content-type": "application/json" },
    ...init,
  });
}

function errorResponse(status: number, code: string, message: string) {
  return new Response(JSON.stringify({ success: false, error: { code, message } }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("apiTmdbService", () => {
  beforeEach(() => {
    document.cookie = "pardeh_csrf=csrf-token";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("requests popular movies through the BFF with pagination", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      envelope({ items: [{ tmdbId: 550, mediaType: "movie", title: "Fight Club" }], meta: { page: 2, pageSize: 20, total: 100, totalPages: 5 } }),
    );
    vi.stubGlobal("fetch", fetcher);

    const result = await apiTmdbService.popularMovies(2);

    expect(result.items[0].title).toBe("Fight Club");
    const [url] = fetcher.mock.calls[0] as [string];
    expect(url).toBe("/api/v1/tmdb/movies/popular?page=2");
  });

  it("encodes search queries and type filters", async () => {
    const fetcher = vi.fn().mockResolvedValue(envelope({ items: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 1 } }));
    vi.stubGlobal("fetch", fetcher);

    await apiTmdbService.search({ q: "breaking bad", type: "series", page: 3 });

    const [url] = fetcher.mock.calls[0] as [string];
    expect(url).toBe("/api/v1/tmdb/search?q=breaking+bad&page=3&type=series");
  });

  it("posts imports to the admin TMDB endpoint with the CSRF header", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      envelope({ created: true, titleId: "title-1", slug: "tmdb-movie-550", seasonsImported: 0, episodesImported: 0 }),
    );
    vi.stubGlobal("fetch", fetcher);

    const result = await apiTmdbService.importTitle({ mediaType: "movie", tmdbId: 550, publish: true });

    expect(result.created).toBe(true);
    const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/admin/tmdb/import");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ mediaType: "movie", tmdbId: 550, publish: true }));
    expect((init.headers as Headers).get("x-csrf-token")).toBe("csrf-token");
  });

  it("surfaces backend TMDB configuration errors as ApiError", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(errorResponse(503, "TMDB_NOT_CONFIGURED", "اتصال TMDB پیکربندی نشده است.")),
    );

    const error = await apiTmdbService.popularTv(1).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 503, code: "TMDB_NOT_CONFIGURED" });
  });

  it("loads the storefront home bundle from the TMDB proxy", async () => {
    const fetcher = vi.fn().mockResolvedValue(envelope({ trending: { items: [], meta: {} } }));
    vi.stubGlobal("fetch", fetcher);

    await apiTmdbService.home();

    const [url] = fetcher.mock.calls[0] as [string];
    expect(url).toBe("/api/v1/tmdb/home");
  });

  it("builds discover queries with filters and sorting", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      envelope({ items: [], meta: { page: 2, pageSize: 20, total: 0, totalPages: 1 } }),
    );
    vi.stubGlobal("fetch", fetcher);

    await apiTmdbService.discover({
      type: "series",
      genre: 18,
      year: 2024,
      minRating: 8,
      sort: "rating",
      page: 2,
    });

    const [url] = fetcher.mock.calls[0] as [string];
    expect(url).toBe("/api/v1/tmdb/discover?page=2&type=series&genre=18&year=2024&minRating=8&sort=rating");
  });

  it("imports storefront titles through the public TMDB import endpoint", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      envelope({ created: true, titleId: "title-2", slug: "tmdb-tv-1396", seasonsImported: 5, episodesImported: 62 }),
    );
    vi.stubGlobal("fetch", fetcher);

    const result = await apiTmdbService.importToLibrary({ mediaType: "series", tmdbId: 1396 });

    expect(result.titleId).toBe("title-2");
    const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/tmdb/import");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ mediaType: "series", tmdbId: 1396 }));
    expect((init.headers as Headers).get("x-csrf-token")).toBe("csrf-token");
  });
});
